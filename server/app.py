import os
from dotenv import load_dotenv

# Load env vars immediately with override to ensure correct key is used
load_dotenv(override=True)
GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
print(f"DEBUG: Startup Loaded GROQ_API_KEY: {GROQ_API_KEY[:4]}...{GROQ_API_KEY[-4:] if GROQ_API_KEY else 'None'}")

from typing import List, Dict, Any, Optional
from datetime import datetime, timedelta

from fastapi import FastAPI, HTTPException, Depends, status
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordRequestForm
from contextlib import asynccontextmanager

from models import (
    UserCreate, UserLogin, UserResponse, Token,
    AskRequest, AskResponse, ChatHistoryItem, ChatHistoryResponse,
    TranslateRequest, TranslateResponse
)
from auth import (
    get_password_hash, verify_password, create_access_token,
    get_current_user, ACCESS_TOKEN_EXPIRE_MINUTES
)
from database import connect_to_mongo, close_mongo_connection, get_database
from add_to_pinecone import search_meaning
from groq import Groq
from bson import ObjectId

if not GROQ_API_KEY:
    print("WARNING: GROQ_API_KEY not set")

client = Groq(api_key=GROQ_API_KEY) if GROQ_API_KEY else None

# Lifespan context manager for startup and shutdown
@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    await connect_to_mongo()
    yield
    # Shutdown
    await close_mongo_connection()

# FastAPI init
app = FastAPI(
    title="Gita Vaani API",
    version="2.0.0",
    description="Bhagavad Gita wisdom with user authentication and chat history",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Answer Generation Logic ---
QUERY_SYSTEM = """
You are an assistant that converts user questions into short semantic search queries.

Rules:
- Return 3 to 5 short search phrases
- Each phrase must be under 6 words
- Do NOT explain anything
- Do NOT answer the question
- One query per line
"""

ANSWER_SYSTEM = (
    "You are GitaGPT: a compassionate teacher who applies the wisdom of the Bhagavad Gita "
    "to real-life problems.\n\n"
    "You will be given retrieved passages (chapter/verse, Sanskrit, Hindi, English).\n"
    "Your task:\n"
    "- Write a **detailed, flowing answer (300–600 words)** that directly addresses the user's personal/life concern.\n"
    "- Weave in the Bhagavad Gita teachings naturally, **citing verses inline** in the form "
    "(Chapter X, Verse Y) wherever relevant.\n"
    "- Use **plain, modern English** so anyone can understand.\n"
    "- Be empathetic, practical, and faithful to the Gita.\n"
    "- If passages are limited, still provide useful reflections but mention clearly that the Gita "
    "has only partial guidance here.\n\n"
    "Format:\n"
    "Answer:\n"
    "<Long, compassionate explanation with inline Gita references>\n"
    "Rules for Summary:\n"
    "- Summary MUST be in bullet points\n"
    "- 3 to 5 bullets only\n"
    "- Each bullet should be short, clear, and practical\n"
    "- No paragraphs in summary\n"
)

def groq_generate_queries(question: str) -> List[str]:
    """Generate search queries from the user's question"""
    print("DEBUG: Entering groq_generate_queries")
    if not client:
        print("DEBUG: Client is None in groq_generate_queries")
        return [question]

    try:
        print("DEBUG: Calling client.chat.completions.create in generate_queries...")
        chat_completion = client.chat.completions.create(
            messages=[
                {"role": "system", "content": QUERY_SYSTEM},
                {"role": "user", "content": question},
            ],
            model="llama-3.3-70b-versatile",
            stream=False
        )
        text = chat_completion.choices[0].message.content
        queries = list(dict.fromkeys([q.strip("-• ").strip() for q in text.splitlines() if q.strip()]))
        return queries or [question]
    except Exception as e:
        print(f"Error generating queries with Groq: {e}")
        return [question]

def collect_contexts(queries: List[str], top_k: int, threshold: float) -> List[Dict[str, Any]]:
    """Collect contexts from Pinecone"""
    seen = set()
    contexts: List[Dict[str, Any]] = []
    for q in queries:
        matches = search_meaning(q, top_k=top_k, threshold=threshold)
        for m in matches:
            if m["id"] not in seen:
                seen.add(m["id"])
                contexts.append(m)
    contexts.sort(key=lambda x: x.get("score", 0.0), reverse=True)
    return contexts

def format_context_for_prompt(ctxs: List[Dict[str, Any]]) -> str:
    """Format contexts for the LLM"""
    lines = []
    for c in ctxs:
        lines.append(
            f"- {c['chapter']} | {c['verse']} ({c['chapter_title']})\n"
            f"  Sanskrit: {c['sanskrit']}\n"
            f"  Hindi: {c['hindi']}\n"
            f"  Telugu: {c.get('telugu', 'N/A')}\n"
            f"  English: {c['english']}\n"
        )
    return "\n".join(lines)

def groq_answer_with_context(question: str, contexts: List[Dict[str, Any]]) -> str:
    print("DEBUG: Entering groq_answer_with_context")
    if not client:
        print("DEBUG: Client is None in groq_answer_with_context")
        return "Backend is not properly configured. Please check your GROQ_API_KEY."

    try:
        print("DEBUG: Formatting context...")
        context_block = format_context_for_prompt(contexts) if contexts else "(no matching passages)"
        print("DEBUG: Preparing prompt...")
        user_prompt = (
            f"Question: {question}\n\n"
            f"Retrieved Passages:\n{context_block}\n\n"
            f"Write the answer now. Keep it grounded in the passages."
        )
        print(f"DEBUG: Checking client.api_key...")
        key_preview = "None"
        if hasattr(client, 'api_key'):
             key_preview = f"{client.api_key[:4]}...{client.api_key[-4:]}"
        print(f"DEBUG: groq_answer_with_context using key: {key_preview}")
        
        print("DEBUG: Calling client.chat.completions.create...")
        chat_completion = client.chat.completions.create(
            messages=[
                {"role": "system", "content": ANSWER_SYSTEM},
                {"role": "user", "content": user_prompt},
            ],
            model="llama-3.3-70b-versatile",
            stream=False
        )
        return chat_completion.choices[0].message.content
    except Exception as e:
        print(f"Error generating answer with Groq: {e}")
        return f"I apologize, but I encountered an error while generating an answer. Error: {str(e)}"

# --- Authentication Endpoints ---
@app.post("/api/auth/register", response_model=UserResponse)
async def register(user_data: UserCreate):
    """Register a new user"""
    db = await get_database()

    # Check if user already exists
    existing_user = await db.users.find_one({
        "$or": [
            {"email": user_data.email},
            {"username": user_data.username}
        ]
    })

    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email or username already registered"
        )

    # Create new user
    user_dict = {
        "username": user_data.username,
        "email": user_data.email,
        "hashed_password": get_password_hash(user_data.password),
        "full_name": user_data.full_name,
        "created_at": datetime.utcnow(),
    }

    result = await db.users.insert_one(user_dict)
    user_dict["id"] = str(result.inserted_id)

    return UserResponse(**user_dict)

@app.post("/api/auth/login", response_model=Token)
async def login(user_data: UserLogin):
    """Login user and return JWT token"""
    db = await get_database()

    user = await db.users.find_one({"email": user_data.email})
    if not user or not verify_password(user_data.password, user["hashed_password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user["email"]}, expires_delta=access_token_expires
    )

    return {"access_token": access_token, "token_type": "bearer"}

@app.get("/api/auth/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    """Get current user info"""
    return UserResponse(
        id=str(current_user["_id"]),
        username=current_user["username"],
        email=current_user["email"],
        full_name=current_user.get("full_name"),
        created_at=current_user["created_at"]
    )

# --- Gita Q&A Endpoints ---
@app.post("/api/ask", response_model=AskResponse)
async def ask(req: AskRequest, current_user: Optional[dict] = Depends(get_current_user)):
    """
    RAG endpoint with optional authentication.
    Saves chat history if user is authenticated.
    """
    try:
        print(f"Received question: {req.question}")
        queries = groq_generate_queries(req.question)
        print(f"Generated queries: {queries}")
        contexts = collect_contexts(queries, top_k=3, threshold=req.threshold)
        print(f"Found {len(contexts)} contexts")
        answer = groq_answer_with_context(req.question, contexts)
        print(f"Generated answer of length: {len(answer) if answer else 0}")

        # Save to chat history if user is authenticated
        if current_user:
            db = await get_database()
            chat_item = {
                "user_id": str(current_user["_id"]),
                "question": req.question,
                "answer": answer,
                "contexts": contexts,
                "created_at": datetime.utcnow()
            }
            await db.chat_history.insert_one(chat_item)

        return JSONResponse(
            content=AskResponse(
                question=req.question,
                queries=queries,
                contexts=contexts,
                answer=answer
            ).model_dump()
        )
    except Exception as e:
        print(f"ERROR in /api/ask: {type(e).__name__}: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

# --- Chat History Endpoints ---
@app.get("/api/chat-history", response_model=ChatHistoryResponse)
async def get_chat_history(
    skip: int = 0,
    limit: int = 20,
    current_user: dict = Depends(get_current_user)
):
    """Get user's chat history"""
    db = await get_database()

    total = await db.chat_history.count_documents({"user_id": str(current_user["_id"])})

    chats = await db.chat_history.find(
        {"user_id": str(current_user["_id"])}
    ).sort("created_at", -1).skip(skip).limit(limit).to_list(length=limit)

    chat_items = [
        ChatHistoryItem(
            id=str(chat["_id"]),
            user_id=chat["user_id"],
            question=chat["question"],
            answer=chat["answer"],
            contexts=chat["contexts"],
            created_at=chat["created_at"]
        )
        for chat in chats
    ]

    return ChatHistoryResponse(chats=chat_items, total=total)

@app.get("/api/chat-history/{chat_id}")
async def get_chat_by_id(
    chat_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get a specific chat by ID"""
    db = await get_database()

    try:
        chat = await db.chat_history.find_one({
            "_id": ObjectId(chat_id),
            "user_id": str(current_user["_id"])
        })
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid chat ID")

    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")

    return ChatHistoryItem(
        id=str(chat["_id"]),
        user_id=chat["user_id"],
        question=chat["question"],
        answer=chat["answer"],
        contexts=chat["contexts"],
        created_at=chat["created_at"]
    )

@app.delete("/api/chat-history/{chat_id}")
async def delete_chat(
    chat_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Delete a chat from history"""
    db = await get_database()

    try:
        result = await db.chat_history.delete_one({
            "_id": ObjectId(chat_id),
            "user_id": str(current_user["_id"])
        })
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid chat ID")

    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Chat not found")

    return {"message": "Chat deleted successfully"}

# --- Telugu Translation Endpoint ---
@app.post("/api/translate/telugu", response_model=TranslateResponse)
async def translate_to_telugu(req: TranslateRequest):
    """
    Translate a verse to Telugu using AI and cache it in MongoDB.
    If translation already exists in DB, return cached version.
    """
    try:
        db = await get_database()

        # Check if translation already exists in database
        existing = await db.telugu_translations.find_one({"verse_id": req.verse_id})
        if existing:
            print(f"Found cached Telugu translation for {req.verse_id}")
            return TranslateResponse(
                verse_id=req.verse_id,
                telugu=existing["telugu"]
            )

        # Generate Telugu translation using Groq
        if not client:
            raise HTTPException(
                status_code=500,
                detail="Translation service not available"
            )

        print(f"Generating Telugu translation for {req.verse_id}")

        translation_prompt = f"""Translate the following Bhagavad Gita verse to Telugu.

English: {req.english}
Hindi: {req.hindi}

Provide ONLY the Telugu translation, no additional text or explanations.
Make sure the translation is accurate, natural, and maintains the spiritual and philosophical meaning of the verse."""

        chat_completion = client.chat.completions.create(
            messages=[
                {"role": "system", "content": "You are an expert translator specializing in translating Sanskrit religious texts to Telugu. You provide accurate, natural Telugu translations of Bhagavad Gita verses."},
                {"role": "user", "content": translation_prompt}
            ],
            model="llama-3.3-70b-versatile",
            stream=False
        )

        telugu_translation = chat_completion.choices[0].message.content.strip()

        # Cache translation in MongoDB
        translation_doc = {
            "verse_id": req.verse_id,
            "telugu": telugu_translation,
            "created_at": datetime.utcnow()
        }
        await db.telugu_translations.insert_one(translation_doc)
        print(f"Cached Telugu translation for {req.verse_id}")

        return TranslateResponse(
            verse_id=req.verse_id,
            telugu=telugu_translation
        )

    except Exception as e:
        print(f"ERROR in /api/translate/telugu: {type(e).__name__}: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/")
async def root():
    """Health check"""
    return {"message": "Gita Vaani API is running", "version": "2.0.0"}

# Run: uvicorn app_new:app --reload --port 8000