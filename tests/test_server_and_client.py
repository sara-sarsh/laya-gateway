"""Integration tests for the FastAPI server and LayaClient SDK."""
import threading
import unittest
from typing import Any, Dict, List, Literal, Optional
from unittest.mock import patch

import httpx
from fastapi.testclient import TestClient
import laya
from laya.agent import Agent
from pydantic import BaseModel, Field

from config import Settings
from laya_client import LayaClient, LayaClientError
from server import create_app


class FakeAgent:
    """Deterministic in-memory stand-in for a loaded Laya Agent (no HF download)."""

    def __init__(self, model_name: str):
        self.model_name = model_name
        self.calls: List[Dict[str, Any]] = []

    def system_one(
        self,
        state: Any,
        questions: Dict[str, Dict[str, Any]],
        lang: Optional[str] = None,
        max_len: Optional[int] = None,
        head_max_len: Optional[int] = None,
    ) -> Dict[str, Any]:
        for qid, qdef in questions.items():
            Agent._check_question(qid, qdef)
        self.calls.append({"state": state, "lang": lang, "max_len": max_len, "head_max_len": head_max_len})

        answers: Dict[str, Any] = {}
        for qid, qdef in questions.items():
            qtype = qdef["type"]
            if qtype == "noul":
                answers[qid] = {
                    "type": "noul",
                    "noul": 0.88,
                    "confidence": 0.88,
                    "answer_confidence": 0.88,
                }
            elif qtype == "choice":
                crit = qdef["criteria"]
                keys = list(crit.keys()) if isinstance(crit, dict) else list(crit)
                prob = round(1.0 / len(keys), 4)
                answers[qid] = {
                    "type": "choice",
                    "choice": keys[0],
                    "probabilities": {k: prob for k in keys},
                    "confidence": 0.85,
                    "answer_confidence": 0.85,
                }
            else:  # score
                crit = qdef["criteria"]
                prob = round(1.0 / len(crit), 4)
                answers[qid] = {
                    "type": "score",
                    "score": float(len(crit) - 1),
                    "legend": {str(i): c for i, c in enumerate(crit)},
                    "probabilities": {str(i): prob for i in range(len(crit))},
                    "confidence": 0.82,
                    "answer_confidence": 0.82,
                }
        return {
            "model": f"fake-{self.model_name}",
            "answers": answers,
            "usage": {"input_tokens": 12, "output_tokens": 0},
        }

    def predict_batch(
        self,
        states: List[Any],
        questions: Dict[str, Dict[str, Any]],
        batch_size: Optional[int] = None,
        **kwargs,
    ) -> List[Dict[str, Any]]:
        return [self.system_one(st, questions, **kwargs) for st in states]


class TicketDecisionSchema(BaseModel):
    team: Literal["frontend", "backend"] = Field(description="Target team")
    severity: int = Field(ge=0, le=2, description="Severity score")
    urgent: bool = Field(description="Is urgent?")


def _make_router() -> laya.Router:
    router = laya.Router(preload=False, max_loaded=3, default="english")
    router.attach("english", FakeAgent("english"))
    router.attach("multilingual", FakeAgent("multilingual"))
    router.attach("typed-decisions", FakeAgent("typed-decisions"))
    return router


class TestServerAndClient(unittest.TestCase):
    def setUp(self):
        self.router = _make_router()
        self.app = create_app(Settings(), router_instance=self.router)
        self.tc = TestClient(self.app)
        self.tc.__enter__()
        self.client = LayaClient(client=self.tc)

    def tearDown(self):
        self.tc.__exit__(None, None, None)

    def test_health_and_models_endpoints(self):
        health_resp = self.tc.get("/health")
        self.assertEqual(health_resp.status_code, 200)
        self.assertIn("X-Process-Time-Ms", health_resp.headers)
        health = health_resp.json()
        self.assertEqual(health["status"], "ok")
        self.assertTrue(health["ready"])
        self.assertFalse(health["model_loading"])
        self.assertEqual(sorted(health["loaded_models"]), ["english", "multilingual", "typed-decisions"])

    def test_health_is_non_blocking_while_model_lock_is_held(self):
        acquired = threading.Event()
        release = threading.Event()

        def hold_lock():
            with self.router._lock:
                acquired.set()
                release.wait(timeout=3.0)

        t = threading.Thread(target=hold_lock, daemon=True)
        t.start()
        try:
            self.assertTrue(acquired.wait(timeout=1.0))
            health_resp = self.tc.get("/health")
            self.assertEqual(health_resp.status_code, 200)
            payload = health_resp.json()
            self.assertTrue(payload["ready"])
            self.assertTrue(payload["model_loading"])
            self.assertEqual(sorted(payload["loaded_models"]), ["english", "multilingual", "typed-decisions"])
        finally:
            release.set()
            t.join(timeout=1.0)

        models = self.client.models()
        self.assertEqual(models["default_model"], "english")
        self.assertEqual(models["project_lang"], "auto")
        self.assertIn("multilingual", models["available"])

    def test_local_model_overrides_and_project_lang_in_app(self):
        cfg = Settings(
            project_lang="fa",
            default_model="multilingual",
            multilingual_model_path="/custom/local/multilingual",
        )
        custom_app = create_app(cfg)
        with TestClient(custom_app) as tc:
            health = tc.get("/health").json()
            self.assertEqual(health["project_lang"], "fa")
            self.assertEqual(health["default_model"], "multilingual")
            models = tc.get("/models").json()
            self.assertEqual(models["available"]["multilingual"], "/custom/local/multilingual")

    def test_route_persian_vs_english_and_override(self):
        q = {"urgent": {"type": "noul", "instructions": "Is urgent?"}}

        fa_route = self.client.route({"title": "خطا در رسم نمودار مشتری"}, q)
        self.assertEqual(fa_route["model"], "multilingual")
        self.assertEqual(fa_route["detection"]["script"], "arabic")

        en_route = self.client.route("The server returns an error on the checkout page", q)
        self.assertEqual(en_route["model"], "english")

        override = self.client.route({"title": "خطا"}, q, model="typed-decisions")
        self.assertEqual(override["model"], "typed-decisions")

        batch_routes = self.client.route_batch(
            [
                {"state": "خطای ورود", "questions": q},
                {"state": "The login service failed to respond in billing", "questions": q},
            ]
        )
        self.assertEqual([r["model"] for r in batch_routes], ["multilingual", "english"])

    def test_missing_weights_returns_503(self):
        # Router with no attached agents and an invalid local checkpoint path
        bad_router = laya.Router(
            models={"english": "/nonexistent/laya/model"},
            default="english",
            preload=False,
        )
        bad_app = create_app(Settings(), router_instance=bad_router)
        with TestClient(bad_app) as tc:
            c = LayaClient(client=tc)
            with self.assertRaises(LayaClientError) as ctx:
                c.predict(
                    "The checkout service failed to respond in time",
                    {"q": {"type": "noul", "instructions": "ok?"}},
                )
            self.assertEqual(ctx.exception.status_code, 503)

    def test_predict_all_question_types_and_state_types(self):
        questions = {
            "team": {
                "type": "choice",
                "instructions": "کدام تیم؟",
                "criteria": {"frontend": "UI", "backend": "API"},
            },
            "urgent": {"type": "noul", "instructions": "فوری؟"},
            "severity": {
                "type": "score",
                "instructions": "شدت؟",
                "criteria": ["کم", "متوسط", "زیاد"],
            },
        }
        res_dict = self.client.predict({"body": "نمودار سیاره مشتری باز نمیشود"}, questions)
        self.assertEqual(res_dict["routing"]["model"], "multilingual")
        self.assertEqual(res_dict["usage"]["output_tokens"], 0)
        self.assertEqual(res_dict["answers"]["team"]["choice"], "frontend")
        self.assertEqual(res_dict["answers"]["urgent"]["noul"], 0.88)
        self.assertEqual(res_dict["answers"]["severity"]["score"], 2.0)

        res_str = self.client.predict("API timeout error in billing", questions, max_len=256, head_max_len=64)
        self.assertEqual(res_str["routing"]["model"], "english")

        res_list = self.client.predict(
            [{"role": "user", "content": "سلام، سایت خطا میده"}],
            questions,
        )
        self.assertEqual(res_list["routing"]["model"], "multilingual")

    def test_predict_batch_preserves_order_across_languages(self):
        q = {"urgent": {"type": "noul", "instructions": "Urgent?"}}
        items = [
            {"state": "سلام خطای سرور داریم", "questions": q},
            {"state": "The billing invoice was not found in the system", "questions": q},
            {"state": "مشکل نمودار نجوم", "questions": q},
        ]
        results = self.client.predict_batch(items, batch_size=2)
        self.assertEqual(len(results), 3)
        self.assertEqual([r["routing"]["model"] for r in results], ["multilingual", "english", "multilingual"])

    def test_decide_with_pydantic_and_json_schema(self):
        out = self.client.decide({"msg": "صفحه چارت کرش کرد"}, TicketDecisionSchema)
        self.assertEqual(out["routing"]["model"], "multilingual")
        self.assertEqual(out["values"]["team"], "frontend")
        self.assertTrue(out["values"]["urgent"])
        self.assertIn("confidence", out)

        out_plain = self.client.decide(
            "Simple outage",
            TicketDecisionSchema,
            return_details=False,
        )
        self.assertEqual(set(out_plain.keys()), {"values"})
        self.assertEqual(out_plain["values"]["team"], "frontend")

    def test_error_status_codes_fail_fast(self):
        # Invalid question -> 422
        with self.assertRaises(LayaClientError) as ctx_422:
            self.client.predict("hello", {"q": {"type": "bogus", "instructions": "x"}})
        self.assertEqual(ctx_422.exception.status_code, 422)

        # Unknown model -> 400 (not 500!)
        with self.assertRaises(LayaClientError) as ctx_model:
            self.client.predict("hello", {"q": {"type": "noul", "instructions": "x"}}, model="no-such-model")
        self.assertEqual(ctx_model.exception.status_code, 400)

        # Unsupported JSON schema -> 400 (SchemaError)
        with self.assertRaises(LayaClientError) as ctx_schema:
            self.client.decide(
                "hello",
                {"type": "object", "properties": {"notes": {"type": "string"}}},
            )
        self.assertEqual(ctx_schema.exception.status_code, 400)
        self.assertIn("notes", str(ctx_schema.exception))

    def test_api_key_authentication(self):
        secured_app = create_app(
            Settings(api_key="top-secret-key"),
            router_instance=_make_router(),
        )
        with TestClient(secured_app) as sec_tc:
            # /health remains open
            self.assertEqual(sec_tc.get("/health").status_code, 200)

            unauth_client = LayaClient(client=sec_tc)
            with self.assertRaises(LayaClientError) as ctx:
                unauth_client.models()
            self.assertEqual(ctx.exception.status_code, 401)

            # Valid X-API-Key
            auth_client = LayaClient(client=sec_tc, api_key="top-secret-key")
            self.assertEqual(auth_client.models()["default_model"], "english")

            # Valid Bearer token
            bearer_resp = sec_tc.get("/models", headers={"Authorization": "Bearer top-secret-key"})
            self.assertEqual(bearer_resp.status_code, 200)

    def test_client_connection_error_wrapped_cleanly(self):
        with LayaClient(base_url="http://127.0.0.1:59999", timeout=0.2, max_retries=0) as bad_client:
            with self.assertRaises(LayaClientError) as ctx:
                bad_client.health()
            self.assertIsNone(ctx.exception.status_code)

    def test_client_sets_x_client_name_header(self):
        c = LayaClient(client=self.tc, client_name="sample-client")
        self.assertEqual(c.client_name, "sample-client")
        self.assertEqual(c.client.headers["X-Client-Name"], "sample-client")
        auto_c = LayaClient(client=self.tc)
        self.assertTrue(len(auto_c.client_name) > 0)
        self.assertEqual(auto_c.client.headers["X-Client-Name"], auto_c.client_name)

    def test_client_bypasses_proxy_env_on_loopback_urls(self):
        with patch("laya_client.httpx.Client", wraps=httpx.Client) as mock_client:
            with LayaClient("http://127.0.0.1:8100"):
                pass
            self.assertFalse(mock_client.call_args.kwargs["trust_env"])

        with patch("laya_client.httpx.Client", wraps=httpx.Client) as mock_client:
            with LayaClient("https://laya.example.com"):
                pass
            self.assertTrue(mock_client.call_args.kwargs["trust_env"])


if __name__ == "__main__":
    unittest.main()
