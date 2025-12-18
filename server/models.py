from pydantic import BaseModel, EmailStr, Field
from typing import List, Dict, Any, Optional
from datetime import datetime
from bson import ObjectId

class PyObjectId(ObjectId):
    @classmethod
    def __get_validators__(cls):
        yield cls.validate

    @classmethod
    def validate(cls, v):
        if not ObjectId.is_valid(v):
            raise ValueError("Invalid ObjectId")
        return ObjectId(v)

    @classmethod
    def __modify_schema__(cls, field_schema):
        field_schema.update(type="string")

class UserCreate(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    email: EmailStr
    password: str = Field(..., min_length=6)
    full_name: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: str
    username: str
    email: str
    full_name: Optional[str] = None
    created_at: datetime

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: Optional[str] = None

class AskRequest(BaseModel):
    question: str = Field(..., min_length=2, description="User's question")
    top_k: int = Field(5, ge=1, le=10, description="How many Pinecone matches to include")
    threshold: float = Field(0.2, ge=0.0, le=1.0, description="Similarity threshold")

class AskResponse(BaseModel):
    question: str
    queries: List[str]
    contexts: List[Dict[str, Any]]
    answer: str

class ChatHistoryItem(BaseModel):
    id: Optional[str] = None
    user_id: str
    question: str
    answer: str
    contexts: List[Dict[str, Any]]
    created_at: datetime = Field(default_factory=datetime.utcnow)

class ChatHistoryResponse(BaseModel):
    chats: List[ChatHistoryItem]
    total: int

class TranslateRequest(BaseModel):
    verse_id: str = Field(..., description="Verse ID in format 'chapter-verse' e.g. '1-1'")
    english: str = Field(..., description="English translation to translate")
    hindi: str = Field(..., description="Hindi translation for context")

class TranslateResponse(BaseModel):
    verse_id: str
    telugu: str
