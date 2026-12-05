from io import BytesIO
from pypdf import PdfReader

def extract_pdf_pages(data: bytes) -> list[tuple[int, str]]:
    reader = PdfReader(BytesIO(data))
    if reader.is_encrypted:
        raise ValueError("Encrypted PDFs are not supported")
    pages = []
    for page_number, page in enumerate(reader.pages, start=1):
        content = (page.extract_text() or "").strip()
        if content:
            pages.append((page_number, content))
    if not pages:
        raise ValueError("No extractable text found. This may be a scanned PDF; OCR is not included yet.")
    return pages

def chunk_pages(pages: list[tuple[int, str]], chunk_size: int = 1000, overlap: int = 150) -> list[tuple[int, str]]:
    result = []
    for page_number, content in pages:
        start = 0
        while start < len(content):
            end = min(start + chunk_size, len(content))
            piece = content[start:end].strip()
            if piece:
                result.append((page_number, piece))
            if end >= len(content):
                break
            start = max(end - overlap, start + 1)
    return result
