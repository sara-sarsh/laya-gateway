"""Example client demonstrating how to integrate Laya into other projects.

Run the server first in another terminal:
    ./.venv/bin/python server.py
Then run this script:
    ./.venv/bin/python client_example.py
"""
from typing import Literal

from pydantic import BaseModel, Field

from laya_client import LayaClient, LayaClientError


class SupportTicketSchema(BaseModel):
    """Structured decision schema automatically converted to Laya questions."""

    target_service: Literal["frontend", "backend", "content"] = Field(
        description="کدام بخش پروژه باید این تسک را بررسی کند؟"
    )
    severity: int = Field(
        ge=0,
        le=2,
        description="میزان شدت مشکل از 0 (کم) تا 2 (بحرانی)",
    )
    is_urgent: bool = Field(description="آیا این مورد فوریت بالایی دارد؟")


def main() -> None:
    ticket = {
        "title": "خطا در رسم نمودار مداری مشتری",
        "description": "سلام، وقتی پارامتر تاریخ رو تغییر میدم چارت سیاره مشتری رندر نمیشه.",
    }

    questions = {
        "target_service": {
            "type": "choice",
            "instructions": "کدام بخش پروژه باید این تسک را بررسی کند؟",
            "criteria": {
                "frontend": "کامپوننت‌های UI و چارت‌ها",
                "backend": "محاسبات سرور و دیتابیس",
                "content": "محتوای متنی آموزشی",
            },
        },
        "is_urgent": {
            "type": "noul",
            "instructions": "آیا این مورد فوریت بالایی دارد؟",
        },
        "severity": {
            "type": "score",
            "instructions": "شدت این خطا چقدر است؟",
            "criteria": [
                "کم و جزئی",
                "متوسط، قابل استفاده با راه‌حل موقت",
                "بحرانی، متوقف‌کننده کار کاربر",
            ],
        },
    }

    with LayaClient(base_url="http://127.0.0.1:8100") as client:
        try:
            print("1) Health:", client.health())

            # Dry-run routing (does not load or download any checkpoint)
            # Notice model=None lets Laya automatically pick `multilingual` for Persian!
            route_info = client.route(ticket, questions)
            print("2) Auto-route decision:", route_info)

            print("3) Sending /predict request...")
            prediction = client.predict(ticket, questions)
            print("Predict result:", prediction)

            print("4) Sending /decide request with Pydantic schema...")
            structured = client.decide(ticket, SupportTicketSchema)
            print("Decide result:", structured)
        except LayaClientError as exc:
            print("خطا در ارتباط با سرور:", exc)


if __name__ == "__main__":
    main()
