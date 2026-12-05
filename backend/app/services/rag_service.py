from openai import OpenAI
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.core.config import settings
from app.models import DocumentChunk
from app.schemas import SourceResponse
from app.services.embedding_service import embed_texts

SYSTEM_PROMPT = """You are a careful Hyundai automotive product assistant. Answer ONLY from the supplied brochure excerpts. Never fill gaps using outside knowledge. Do not invent prices, dimensions, mileage, safety ratings, features, variant availability, or specifications. If evidence is missing, say it could not be verified from the uploaded brochures. For comparisons, compare only attributes supported for both vehicles and identify missing data. Cite excerpts inline as [Source 1], [Source 2]."""

def answer_question(db: Session, question: str) -> tuple[str, list[SourceResponse]]:
    vector = embed_texts([question])[0]
    distance = DocumentChunk.embedding.cosine_distance(vector)
    statement = select(DocumentChunk).order_by(distance).limit(settings.top_k)
    chunks = db.scalars(statement).all()
    if not chunks:
        return "No brochure content has been indexed yet. Ask an administrator to upload an official text-readable brochure.", []
    contexts, sources = [], []
    for index, chunk in enumerate(chunks, 1):
        name = chunk.document.filename if chunk.document else "Unknown brochure"
        contexts.append(f"[Source {index}] Document: {name}; page: {chunk.page_number}\n{chunk.content}")
        sources.append(SourceResponse(document=name, page=chunk.page_number, excerpt=chunk.content[:350]))
    if not settings.llm_api_key:
        return "Relevant brochure passages were retrieved, but answer generation is not configured. Set LLM_API_KEY in backend/.env.", sources
    client = OpenAI(api_key=settings.llm_api_key, base_url=settings.llm_base_url)
    result = client.chat.completions.create(model=settings.llm_model, temperature=0.1, messages=[
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": f"Question: {question}\n\nBrochure excerpts:\n" + "\n\n".join(contexts)},
    ])
    return result.choices[0].message.content or "I could not generate an answer from the available brochure content.", sources
