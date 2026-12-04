"""CLADE AI service — Python FastAPI. Internal only: the NestJS backend is
the ONLY caller; the frontend never calls this service directly.
Auth: X-AI-Service-Token header. Scaffold only — LLM/RAG/STT/TTS in AI slice."""

import hmac
import os

from fastapi import FastAPI, Header, HTTPException

app = FastAPI(title="CLADE AI Service")


def require_service_token(token: str | None) -> None:
    # Audit fix: presence-only check accepted ANY non-empty token. Now the
    # token is compared (constant-time) against AI_SERVICE_TOKEN from env,
    # and the service fails closed when the env token is not configured.
    expected = os.environ.get("AI_SERVICE_TOKEN", "")
    if not expected:
        raise HTTPException(status_code=401, detail="service token not configured")
    if not token or not hmac.compare_digest(token, expected):
        raise HTTPException(status_code=401, detail="invalid service token")


@app.get("/health")
def health() -> dict:
    return {"ok": True, "service": "clade-ai"}


import re
from datetime import date, timedelta

BOOK_WORDS = ("احجز", "حجز", "موعد", "book", "appointment")
DOCTOR_WORDS = ("دكتور", "دكتورة", "dr", "doctor")

def _booking_intent(text: str, doctors: list[str], services: list[str]) -> dict | None:
    """STUB (Slice 1): rule-based booking intent, NO LLM key required.
    The AI slice will replace this with GPT + function-calling + RAG.
    Never used for diagnosis — booking only."""
    low = text.lower()
    if not any(w in low for w in BOOK_WORDS):
        return None
    day: str | None = None
    if "بكرة" in text or "tomorrow" in low:
        day = (date.today() + timedelta(days=1)).isoformat()
    elif "اليوم" in text or "today" in low:
        day = date.today().isoformat()
    else:
        m = re.search(r"(\d{4}-\d{2}-\d{2})", text)
        day = m.group(1) if m else None
    tm = re.search(r"(\d{1,2}):(\d{2})", text)
    time = f"{int(tm.group(1)):02d}:{tm.group(2)}" if tm else None
    doctor = next((d for d in doctors if d in text), None)
    service = next((s for s in services if s in text), None)
    return {"intent": "book", "doctor": doctor, "service": service,
            "date": day, "time": time,
            "confidence": 0.9 if (day and time) else 0.5,
            "reply_ar": "تمام، بحجز لك موعد" + (f" يوم {day}" if day else "") + (f" الساعة {time}" if time else "") + " — أكّد لي الدكتور والخدمة.",
            "note": "stub — rule-based intent, AI slice will use LLM"}


@app.post("/internal/ai/chat")
def chat(payload: dict, x_ai_service_token: str | None = Header(default=None)) -> dict:
    require_service_token(x_ai_service_token)
    text = str(payload.get("message", ""))
    intent = _booking_intent(text, payload.get("doctors", []), payload.get("services", []))
    if intent:
        return {"ok": True, **intent}
    return {"ok": True, "intent": "other",
            "reply_ar": "أهلاً بيك، أقدر أساعدك في الحجز أو الأسعار أو أقرب فرع.",
            "note": "stub — AI slice not implemented"}
