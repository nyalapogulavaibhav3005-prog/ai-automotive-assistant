# Hyundai AI Automotive Assistant

A brochure-grounded AI assistant for Hyundai vehicle discovery, comparison, and recommendations. Answers are retrieved from uploaded brochures, include document/page references, and should identify missing evidence instead of inventing specifications.

## Repository structure
- `backend/` — FastAPI, JWT authentication, PDF ingestion, embeddings, PostgreSQL/pgvector retrieval, RAG chat.
- `frontend/` — responsive Next.js interface for account access, brochure uploads, suggested questions, and formatted AI chat.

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
Copy `.env.example` to `.env`. Set `DATABASE_URL`, a long random `JWT_SECRET` (at least 32 random bytes), and `LLM_API_KEY`. Start:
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

## Authentication in Swagger UI
All protected routes use the same HTTP Bearer JWT dependency.

To test protected endpoints such as `GET /api/auth/me`, `POST /api/documents/upload`, and `POST /api/chat`:

1. Call `POST /api/auth/login` with JSON containing your email and password.
2. Copy the `access_token` value from the response.
3. Click **Authorize** in Swagger UI and paste the token (without quotes or the `Bearer ` prefix).
4. Click **Authorize**, then **Close**.
5. Execute any protected endpoint.

The frontend uses the same JSON login endpoint, stores the access token in the current browser tab's `sessionStorage`, and automatically sends it as `Authorization: Bearer <token>` on protected API requests. A page refresh restores the signed-in session; signing out clears it. Normal users do not need to open Swagger UI or authorize routes manually. There is no separate OAuth2 password-flow endpoint.

## Frontend experience

The frontend guides users through sign-in, brochure-library setup, and the assistant chat. It includes responsive layouts, suggested questions, automatic scrolling to the latest message, a chat loading indicator, and reduced-motion support for users who prefer less animation.

Assistant answers are displayed with readable paragraphs, Markdown-style headings, bold and italic text, inline code, and ordered or unordered lists. The chat does not display a separate source panel; source-grounded retrieval and backend citations remain part of the RAG pipeline, while inline `[Source N]` markers are hidden in the chat presentation.

## First admin account
The first account registered in a fresh database is automatically made the initial administrator. Later accounts are regular users. If an existing installation has no administrator, the first authenticated user is promoted on `GET /api/auth/me`.

Upload a text-readable official PDF brochure from the frontend or through Swagger UI after authorizing.

## API endpoints
- `POST /api/auth/register`
- `POST /api/auth/login` (JSON login for application clients)
- `GET /api/auth/me` (authenticated)
- `POST /api/documents/upload` (authenticated)
- `GET /api/documents` (authenticated)
- `POST /api/chat` (authenticated)
- `GET /health`

## Accuracy and limitations
No Hyundai specifications are hard-coded. Upload current, authorized brochures before product questions. Scanned PDFs need OCR, which is not implemented yet. Configure `LLM_API_KEY` to generate answers; without it, retrieval still returns source passages and a configuration message. Verify generated responses against cited source pages.

## Before production
Add database migrations, automated tests, OCR, upload malware scanning, rate limiting, password reset/email verification, admin management, logging/monitoring, backups, and a security review. Never commit secrets or private customer documents.
