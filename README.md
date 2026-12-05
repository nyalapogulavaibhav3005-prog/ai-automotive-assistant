# Hyundai AI Automotive Assistant

A brochure-grounded AI assistant for Hyundai vehicle discovery, comparison, and recommendations. Answers are retrieved from administrator-uploaded brochures, include document/page references, and should identify missing evidence instead of inventing specifications.

## Repository structure
- `backend/` — FastAPI, JWT authentication, PDF ingestion, embeddings, PostgreSQL/pgvector retrieval, RAG chat.
- `frontend/` — Next.js interface for sign-in, chat, suggested questions, and source inspection.

## Stack
Next.js 15, React, TypeScript, Python 3.11+, FastAPI, SQLAlchemy, PostgreSQL + pgvector, Sentence Transformers, and an OpenAI-compatible LLM endpoint.

## Run locally

### Database
Create a PostgreSQL database named `hyundai_assistant` and enable pgvector:
```sql
CREATE DATABASE hyundai_assistant;
CREATE EXTENSION IF NOT EXISTS vector;
```
The database user needs permission to create the extension, or an administrator must enable it.

### Backend
```bash
cd backend
python -m venv .venv
# Windows PowerShell: .venv\\Scripts\\Activate.ps1
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
```
Copy `.env.example` to `.env`. Set `DATABASE_URL`, a long random `JWT_SECRET`, and `LLM_API_KEY`. Start:
```bash
uvicorn app.main:app --reload
```
API docs: http://localhost:8000/docs

### Frontend
In another terminal:
```bash
cd frontend
npm install
npm run dev
```
Open http://localhost:3000. Set `NEXT_PUBLIC_API_URL` if the API runs elsewhere.

### First admin account
Register via `POST /api/auth/register`, then promote a trusted account directly in your database:
```sql
UPDATE users SET is_admin = TRUE WHERE email = 'admin@example.com';
```
Sign in through the frontend. Upload a text-readable official PDF through `POST /api/documents/upload` in Swagger UI (`/docs`) with the bearer token.

## API endpoints
- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/documents/upload` (admin)
- `GET /api/documents` (admin)
- `POST /api/chat` (authenticated)
- `GET /health`

## Accuracy and limitations
No Hyundai specifications are hard-coded. Upload current, authorized brochures before product questions. Scanned PDFs need OCR, which is not implemented yet. Configure `LLM_API_KEY` to generate answers; without it, retrieval still returns source passages and a configuration message. Verify generated responses against cited source pages.

## Before production
Add database migrations, automated tests, OCR, upload malware scanning, rate limiting, password reset/email verification, admin management, logging/monitoring, backups, and a security review. Never commit secrets or private customer documents.
