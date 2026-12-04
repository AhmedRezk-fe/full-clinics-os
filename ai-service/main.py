"""CLADE AI service — Python FastAPI. Internal only: the NestJS backend is
the ONLY caller; the frontend never calls this service directly.
Auth: X-AI-Service-Token header. Scaffold only — LLM/RAG/STT/TTS in AI slice."""

from fastapi import FastAPI, Header, HTTPException

app = FastAPI(title="CLADE AI Service")


def require_service_token(token: str | None) -> None:
    # TODO: compare against AI_SERVICE_TOKEN from env (constant-time).
    if not token:
        raise HTTPException(status_code=401, detail="missing service token")


@app.get("/health")
def health() -> dict:
    return {"ok": True, "service": "clade-ai"}


@app.post("/internal/ai/chat")
def chat(payload: dict, x_ai_service_token: str | None = Header(default=None)) -> dict:
    require_service_token(x_ai_service_token)
    # TODO (AI slice): LLM + RAG over the clinic Knowledge Base,
    # temperature 0.0-0.2, answers only from KB, no final diagnosis.
    return {"ok": True, "reply": None, "note": "stub — AI slice not implemented"}
