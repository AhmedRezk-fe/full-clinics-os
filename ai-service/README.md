# AI Service — CLADE Clinics OS

Python FastAPI — **internal only**. Called by the NestJS backend via
`X-AI-Service-Token`. The frontend never calls this service directly.

## Run
```bash
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --port 8001
```

## Endpoints (scaffold)
- `GET /health`
- `POST /internal/ai/chat` — stub; LLM + RAG land in the AI slice.
