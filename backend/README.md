# FastAPI backend

## Prerequisites
- Python 3.11+
- PostgreSQL with the pgvector extension
- LLM API key for generated responses (retrieval can be inspected without it)

## Setup

From this directory:

```bash
python -m venv .venv
# Windows PowerShell: .venv\\Scripts\\Activate.ps1
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
```

Copy `.env.example` to `.env` (Windows PowerShell: `Copy-Item .env.example .env`) and configure `DATABASE_URL`, a long random `JWT_SECRET`, and `LLM_API_KEY`. Create the database and enable pgvector:

```sql
CREATE DATABASE hyundai_assistant;
CREATE EXTENSION IF NOT EXISTS vector;
```

Run `uvicorn app.main:app --reload` and open http://localhost:8000/docs.

## First admin account
Register via `POST /api/auth/register`, then promote the account directly in your trusted database console:

```sql
UPDATE users SET is_admin = TRUE WHERE email = 'admin@example.com';
```

Do not expose public admin registration. The upload and brochure-list endpoints require admin authentication.

## API
- `POST /api/auth/register` — register with email and password (minimum 8 characters)
- `POST /api/auth/login` — receive a JWT bearer token
- `POST /api/documents/upload` — upload a text-readable PDF (admin only)
- `GET /api/documents` — list indexed PDFs (admin only)
- `POST /api/chat` — ask a question (authenticated)
- `GET /health` — health check

## Limitations
Scanned PDFs require OCR, which is not included yet. Embedding model downloads on first use and produces 384-dimensional vectors. The app currently creates tables on startup; add Alembic migrations before production. This is an assessment MVP and needs security review, rate limiting, upload scanning, and operational hardening before public deployment.
