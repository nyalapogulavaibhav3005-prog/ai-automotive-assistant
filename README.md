# Hyundai AI Automotive Assistant

A brochure-grounded AI assistant for Hyundai vehicle discovery, comparison, and recommendations. It answers from administrator-uploaded brochures, cites document/page sources, and must say when evidence is missing rather than inventing specifications.

## Planned stack
- Frontend: Next.js + Tailwind CSS
- API: Python + FastAPI
- Database: PostgreSQL + pgvector
- Retrieval: Sentence Transformers
- Generation: configurable LLM provider

## MVP milestones
1. Authentication and role-based admin access
2. PDF brochure upload and text extraction
3. Chunking, embeddings, and vector search
4. RAG chat with source citations
5. Vehicle comparisons and recommendation UX
6. Frontend, tests, and deployment

## Accuracy policy
No vehicle specifications are hard-coded. Upload current, authorized Hyundai brochures before asking product questions. The assistant should clearly identify facts that cannot be verified from the indexed documents.

This repository is being built iteratively. Setup instructions will be added as the application becomes runnable.
