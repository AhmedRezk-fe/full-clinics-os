"""AI service tests — SAME cases locally and in CI (Dual Test, Section 5 of
the Full-Test Protocol): health, no token -> 401, wrong token -> 401,
fail-closed when the token is not configured, Arabic + English booking
intent -> intent + execution fields, non-booking -> 'other'.

Run: pytest (from ai-service/). The CI ai-service job runs pytest too
once the workflow is updated via the web UI (follow-up: ci.yml cannot be
written by the GitHub App); until then the backend E2E covers the same
intent contract through the Backend with a fake AI client.
"""
import os
from datetime import date, timedelta

import pytest
from fastapi.testclient import TestClient

os.environ["AI_SERVICE_TOKEN"] = "test-token-123"
import main  # noqa: E402

client = TestClient(main.app)
HEADERS = {"X-AI-Service-Token": "test-token-123"}
DOCTORS = ["د. سارة أحمد", "د. محمد علي"]
SERVICES = ["كشف عام", "تنظيف أسنان"]


def test_health():
    assert client.get("/health").json() == {"ok": True, "service": "clade-ai"}


def test_chat_no_token_401():
    assert client.post("/internal/ai/chat", json={"message": "احجز"}).status_code == 401


def test_chat_wrong_token_401():
    r = client.post(
        "/internal/ai/chat",
        json={"message": "احجز"},
        headers={"X-AI-Service-Token": "wrong"},
    )
    assert r.status_code == 401


def test_chat_fail_closed_when_token_not_configured(monkeypatch):
    monkeypatch.delenv("AI_SERVICE_TOKEN", raising=False)
    r = client.post(
        "/internal/ai/chat",
        json={"message": "احجز"},
        headers={"X-AI-Service-Token": "anything"},
    )
    assert r.status_code == 401


def test_chat_arabic_booking_intent():
    r = client.post(
        "/internal/ai/chat",
        json={
            "message": "احجز مع د. سارة أحمد كشف عام بكرة الساعة 10:00",
            "doctors": DOCTORS,
            "services": SERVICES,
        },
        headers=HEADERS,
    )
    assert r.status_code == 200
    body = r.json()
    assert body["intent"] == "book"
    assert body["doctor"] == "د. سارة أحمد"
    assert body["service"] == "كشف عام"
    assert body["date"] == (date.today() + timedelta(days=1)).isoformat()
    assert body["time"] == "10:00"
    assert body["confidence"] == 0.9


def test_chat_english_booking_intent():
    r = client.post(
        "/internal/ai/chat",
        json={
            "message": "Book an appointment with Dr Sara general checkup tomorrow 14:00",
            "doctors": ["Dr Sara"],
            "services": ["general checkup"],
        },
        headers=HEADERS,
    )
    assert r.status_code == 200
    body = r.json()
    assert body["intent"] == "book"
    assert body["doctor"] == "Dr Sara"
    assert body["service"] == "general checkup"
    assert body["date"] == (date.today() + timedelta(days=1)).isoformat()
    assert body["time"] == "14:00"


def test_chat_non_booking_is_other():
    r = client.post(
        "/internal/ai/chat",
        json={"message": "كم سعر الكشف؟", "doctors": DOCTORS, "services": SERVICES},
        headers=HEADERS,
    )
    assert r.status_code == 200
    assert r.json()["intent"] == "other"


def test_chat_incomplete_booking_low_confidence():
    # "احجز" with no doctor/service/date/time -> book intent, confidence 0.5.
    r = client.post(
        "/internal/ai/chat",
        json={"message": "عايز احجز", "doctors": DOCTORS, "services": SERVICES},
        headers=HEADERS,
    )
    assert r.status_code == 200
    body = r.json()
    assert body["intent"] == "book"
    assert body["confidence"] == 0.5
    assert body["doctor"] is None
