"""Reference patterns for integrating Laya into downstream applications."""
from typing import Any, Dict, List, Literal

from pydantic import BaseModel, Field

from laya_client import LayaClient, LayaClientError


class TicketTriageDecision(BaseModel):
    """Pydantic schema usable directly with client.decide(...)."""

    category: Literal["billing", "bug", "feature", "general"] = Field(
        description="Primary category of the incoming message"
    )
    severity: int = Field(
        ge=0,
        le=3,
        description="Urgency severity from 0 (low) to 3 (critical)",
    )
    requires_human_review: bool = Field(
        description="Does this request need manual human escalation?"
    )


def analyze_persian_and_english_batch(
    items: List[Dict[str, Any]],
    base_url: str = "http://127.0.0.1:8100",
    client_name: str = "sample-app",
):
    """Batch-classify multilingual items with confidence gating."""
    questions = {
        "sentiment": {
            "type": "choice",
            "instructions": "What is the overall sentiment of this item?",
            "criteria": {
                "positive": "Favorable, constructive, or growth-oriented",
                "negative": "Complaint, outage, risk, or negative impact",
                "neutral": "Informational or balanced statement",
            },
        },
        "is_urgent": {
            "type": "noul",
            "instructions": "Does this item require immediate action?",
        },
        "impact": {
            "type": "score",
            "instructions": "How high is the operational impact?",
            "criteria": ["minimal", "moderate", "high", "critical"],
        },
    }

    batch_payload = [
        {"state": item, "questions": questions}  # model omitted -> auto-routes Persian to multilingual
        for item in items
    ]

    with LayaClient(base_url=base_url, client_name=client_name, timeout=30.0) as client:
        try:
            results = client.predict_batch(batch_payload, batch_size=8)
        except LayaClientError as exc:
            raise RuntimeError(f"Laya decision service failed: {exc}") from exc

    processed = []
    for item, res in zip(items, results):
        ans = res["answers"]
        escalate = ans["sentiment"]["answer_confidence"] < 0.70
        processed.append(
            {
                "id": item.get("id"),
                "sentiment": ans["sentiment"]["choice"],
                "sentiment_confidence": ans["sentiment"]["answer_confidence"],
                "is_urgent_prob": ans["is_urgent"]["noul"],
                "impact_score": ans["impact"]["score"],
                "escalate_to_llm": escalate,
            }
        )
    return processed
