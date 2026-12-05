from pathlib import Path
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlalchemy.orm import Session
from app.core.config import settings
from app.core.security import get_current_user, require_admin
from app.db import get_db
from app.models import Document, DocumentChunk, User
from app.services.embedding_service import embed_texts
from app.services.pdf_service import chunk_pages, extract_pdf_pages

router = APIRouter(prefix="/api/documents", tags=["Brochures"])

@router.post("/upload", status_code=201)
async def upload_brochure(file: UploadFile = File(...), admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    if file.content_type != "application/pdf" and not (file.filename or "").lower().endswith(".pdf"):
        raise HTTPException(status_code=415, detail="Only PDF brochures are supported")
    data = await file.read(settings.max_upload_mb * 1024 * 1024 + 1)
    if len(data) > settings.max_upload_mb * 1024 * 1024:
        raise HTTPException(status_code=413, detail=f"PDF exceeds {settings.max_upload_mb} MB limit")
    try:
        pages = extract_pdf_pages(data)
        pieces = chunk_pages(pages)
        if not pieces:
            raise HTTPException(status_code=422, detail="No selectable text was found. Please upload a text-readable PDF brochure.")
        vectors = embed_texts([piece for _, piece in pieces])
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=422, detail=f"Could not process this PDF: {exc}") from exc
    document = Document(filename=Path(file.filename or "brochure.pdf").name[:255], uploaded_by=admin.id)
    db.add(document)
    db.flush()
    for index, ((page_number, content), vector) in enumerate(zip(pieces, vectors)):
        db.add(DocumentChunk(document_id=document.id, chunk_index=index, page_number=page_number, content=content, embedding=vector))
    db.commit()
    return {"id": document.id, "filename": document.filename, "pages_with_text": len(pages), "chunks_indexed": len(pieces)}

@router.get("")
def list_documents(_: User = Depends(get_current_user), db: Session = Depends(get_db)):
    docs = db.query(Document).order_by(Document.created_at.desc()).all()
    return [{"id": doc.id, "filename": doc.filename, "created_at": doc.created_at} for doc in docs]
