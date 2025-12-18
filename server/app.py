# app.py
import os
from typing import List, Dict, Any, Iterable
from dataclasses import dataclass

from fastapi import FastAPI, HTTPException, Query
from fastapi.responses import JSONResponse, StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

# --- Bring in your Pinecone search helper --------------------
# Assume search_meaning is importable from your current file/module.
# If the code you posted lives in gita_index.py, use:
#   from gita_index import search_meaning
# Otherwise, adjust this import to wherever search_meaning() resides.
from add_to_pinecone import search_meaning

# --- Groq client ---------------------------------------------
from groq import Groq

GROQ_API_KEY = ""
if not GROQ_API_KEY:
    raise RuntimeError("Set GROQ_API_KEY")

client = Groq(api_key=GROQ_API_KEY)

# You can switch models here if you like
GROQ_MODEL_FOR_QUERY = "openai/gpt-oss-20b"
GROQ_MODEL_FOR_ANSWER = "openai/gpt-oss-20b"

# --- FastAPI init --------------------------------------------
app = FastAPI(
    title="Gita RAG API (Groq + Pinecone)",
    version="1.0.0",
    description="Ask questions; Groq decides what to search in Pinecone (Bhagavad Gita) and explains the answer with citations."
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
# --- Schemas --------------------------------------------------
class AskRequest(BaseModel):
    question: str = Field(..., min_length=2, description="User's question")
    top_k: int = Field(5, ge=1, le=10, description="How many Pinecone matches to include")
    threshold: float = Field(0.2, ge=0.0, le=1.0, description="Similarity threshold")

class AskResponse(BaseModel):
    question: str
    queries: List[str]
    contexts: List[Dict[str, Any]]
    answer: str

# --- Helpers --------------------------------------------------
QUERY_GEN_SYSTEM = (
    "You are an expert query generator for a Bhagavad Gita retrieval system.\n"
    "Given a user’s life question, extract the core spiritual themes.\n"
    "Produce EXACTLY 2–3 short search tags (2–3 words each) that best retrieve relevant verses.\n"
    "Rules:\n"
    "- Tags ONLY, one per line.\n"
    "- No numbering, bullets, or commentary.\n"
    "- Keep them broad yet precise (e.g., 'karma yoga', 'selfless action', 'detachment').\n"
)



ANSWER_SYSTEM = (
    "You are GitaGPT: a compassionate teacher who applies the wisdom of the Bhagavad Gita "
    "to real-life problems.\n\n"
    "You will be given retrieved passages (chapter/verse, Sanskrit, Hindi, English).\n"
    "Your task:\n"
    "- Write a **detailed, flowing answer (300–600 words)** that directly addresses the user’s personal/life concern.\n"
    "- Weave in the Bhagavad Gita teachings naturally, **citing verses inline** in the form "
    "(Chapter X, Verse Y) wherever relevant.\n"
    "- Use **plain, modern English** so anyone can understand.\n"
    "- Be empathetic, practical, and faithful to the Gita.\n"
    "- If passages are limited, still provide useful reflections but mention clearly that the Gita "
    "has only partial guidance here.\n\n"
    "Format:\n"
    "Answer:\n"
    "<Long, compassionate explanation with inline Gita references>\n"
)


def groq_generate_queries(question: str) -> List[str]:
    """Ask Groq to generate 1–3 Pinecone search queries from the user's question."""
    chat_completion = client.chat.completions.create(
        messages=[
            {"role": "system", "content": ANSWER_SYSTEM},
            {"role": "user", "content": question},
        ],
        model="llama-3.3-70b-versatile",
        stream=False
    )
    text = chat_completion.choices[0].message.content
    # Split lines, dedupe, strip empties
    queries = list(dict.fromkeys([q.strip("-• ").strip() for q in text.splitlines() if q.strip()]))
    # Fallback: if Groq returned nothing for some reason, use the original question
    return queries or [question]

def collect_contexts(queries: List[str], top_k: int, threshold: float) -> List[Dict[str, Any]]:
    """Run each query via Pinecone helper and merge unique results (by id)."""
    seen = set()
    contexts: List[Dict[str, Any]] = []
    for q in queries:
        matches = search_meaning(q, top_k=top_k, threshold=threshold)
        for m in matches:
            # m has: score, id, chapter, chapter_title, verse, sanskrit, hindi, english
            if m["id"] not in seen:
                seen.add(m["id"])
                contexts.append(m)
    # Keep best-first by score desc
    contexts.sort(key=lambda x: x.get("score", 0.0), reverse=True)
    return contexts

def format_context_for_prompt(ctxs: List[Dict[str, Any]]) -> str:
    """Make a compact context block for the LLM."""
    lines = []
    for c in ctxs:
        lines.append(
            f"- {c['chapter']} | {c['verse']} ({c['chapter_title']})\n"
            f"  Sanskrit: {c['sanskrit']}\n"
            f"  Hindi: {c['hindi']}\n"
            f"  English: {c['english']}\n"
        )
    return "\n".join(lines)

def groq_answer_with_context(question: str, contexts: List[Dict[str, Any]]) -> str | None:
    """Ask Groq to synthesize a final answer using retrieved contexts."""
    context_block = format_context_for_prompt(contexts) if contexts else "(no matching passages)"
    user_prompt = (
        f"Question: {question}\n\n"
        f"Retrieved Passages:\n{context_block}\n\n"
        f"Write the answer now. Keep it grounded in the passages."
    )
    chat_completion = client.chat.completions.create(
        messages=[
            {"role": "system", "content": ANSWER_SYSTEM},
            {"role": "user", "content": user_prompt},
        ],
        model="llama-3.3-70b-versatile",
        stream=False
    )
    return chat_completion.choices[0].message.content


# --- Endpoints -----------------------------------------------

@app.post("/ask", response_model=AskResponse)
def ask(req: AskRequest):
    """
    RAG endpoint (non-streaming).
    1) Groq generates search queries
    2) Pinecone retrieval via search_meaning
    3) Groq synthesizes answer with citations
    """
    try:
        queries = groq_generate_queries(req.question)
        contexts = collect_contexts(queries, top_k=3, threshold=req.threshold)
        answer = groq_answer_with_context(req.question, contexts)
        return JSONResponse(
            content=AskResponse(
                question=req.question,
                queries=queries,
                contexts=contexts,
                answer=answer
            ).model_dump()
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# --- Run: uvicorn app:app --reload ---------------------------
