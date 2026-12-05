from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.core.security import get_current_user
from app.db import get_db
from app.models import User
from app.schemas import ChatRequest, ChatResponse
from app.services.rag_service import answer_question

router = APIRouter(prefix="/api", tags=["AI Assistant"])

@router.post("/chat", response_model=ChatResponse)
def chat(payload: ChatRequest, _: User = Depends(get_current_user), db: Session = Depends(get_db)):
    answer, sources = answer_question(db, payload.question)
    return ChatResponse(answer=answer, sources=sources)
