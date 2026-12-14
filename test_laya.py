"""Quick smoke test for Laya routing, schema planning, and local FastAPI service.

Run:
    ./.venv/bin/python test_laya.py
Full test suite:
    ./.venv/bin/python -m unittest discover -s tests -v
"""
import time

from fastapi.testclient import TestClient
from laya import Router
from laya.structured import questions_from_json_schema

import server


def main() -> None:
    print("=== در حال راه‌اندازی Laya Router (System 1 Decision Engine) ===")
    start_time = time.time()
    router = Router(preload=False)
    print(f"روتر با موفقیت آماده شد (زمان: {time.time() - start_time:.4f} ثانیه)")

    persian_state = {
        "subject": "مشکل در اجرای محاسبات مداری سیارات",
        "body": "سلام، هنگام محاسبه مختصات مریخ با انجین Skyfield خطای تایم‌اوت دریافت می‌کنم. آیا باگ سرور است؟",
    }
    english_state = "The checkout service throws an internal server error when applying a promo code."

    questions = {
        "category": {
            "type": "choice",
            "instructions": "این درخواست مربوط به کدام بخش است؟",
            "criteria": {
                "astronomy_engine": "محاسبات موقعیت سیارات و اجرام نجومی",
                "account_billing": "مشکلات اشتراک، حساب کاربری و پرداخت",
                "ui_bug": "مشکلات ظاهری و فرانت‌اند سایت",
            },
        },
        "is_bug": {
            "type": "noul",
            "instructions": "آیا این مورد یک باگ نرم‌افزاری گزارش شده است؟",
        },
    }

    fa_decision = router.route(persian_state, questions)
    en_decision = router.route(english_state, questions)
    assert fa_decision.model == "multilingual", f"Expected multilingual, got {fa_decision}"
    assert en_decision.model == "english", f"Expected english, got {en_decision}"
    print("تست روتینگ خودکار:")
    print(f"  - ورودی فارسی -> {fa_decision.model} ({fa_decision.reason})")
    print(f"  - ورودی انگلیسی -> {en_decision.model} ({en_decision.reason})")

    planned = questions_from_json_schema(
        {
            "type": "object",
            "properties": {
                "urgent": {"type": "boolean", "description": "Is urgent?"},
                "severity": {"type": "integer", "minimum": 0, "maximum": 2},
            },
        }
    )
    assert set(planned) == {"urgent", "severity"}

    with TestClient(server.app) as client:
        health = client.get("/health")
        assert health.status_code == 200, health.text
        route_resp = client.post("/route", json={"state": persian_state, "questions": questions})
        assert route_resp.status_code == 200, route_resp.text
        assert route_resp.json()["routing"]["model"] == "multilingual"
        bad_resp = client.post("/predict", json={"state": "hi", "questions": {"x": {"type": "bad"}}})
        assert bad_resp.status_code == 422, bad_resp.text

    print("همه تست‌های Smoke Test با موفقیت پاس شدند.")


if __name__ == "__main__":
    main()
