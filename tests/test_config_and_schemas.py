"""Unit tests for configuration and request schema validation."""
import os
import unittest
from unittest.mock import patch

from pydantic import ValidationError

from config import Settings
from schemas import (
    BatchPredictionRequest,
    DecideRequest,
    PredictionRequest,
    RouteRequest,
    serialize_questions,
)


class TestSettings(unittest.TestCase):
    def test_defaults(self):
        with patch.dict(os.environ, {}, clear=True):
            cfg = Settings.from_env()
        self.assertEqual(cfg.host, "127.0.0.1")
        self.assertEqual(cfg.port, 8100)
        self.assertEqual(cfg.default_model, "english")
        self.assertFalse(cfg.preload)
        self.assertEqual(cfg.max_loaded, 2)
        self.assertIsNone(cfg.api_key)
        self.assertEqual(cfg.cors_origins, ["*"])

    def test_env_overrides(self):
        env = {
            "LAYA_HOST": "0.0.0.0",
            "LAYA_PORT": "9000",
            "LAYA_DEFAULT_MODEL": "multilingual",
            "LAYA_PRELOAD": "true",
            "LAYA_PRELOAD_MODELS": "english, multilingual",
            "LAYA_MAX_LOADED": "3",
            "LAYA_DEVICE": "cpu",
            "LAYA_AUTO_TASK_DETECTION": "1",
            "LAYA_API_KEY": "secret-token",
            "LAYA_CORS_ORIGINS": "https://app.example.com, http://localhost:3000",
            "LAYA_LOG_LEVEL": "debug",
        }
        with patch.dict(os.environ, env, clear=True):
            cfg = Settings.from_env()
        self.assertEqual(cfg.host, "0.0.0.0")
        self.assertEqual(cfg.port, 9000)
        self.assertEqual(cfg.default_model, "multilingual")
        self.assertTrue(cfg.preload)
        self.assertEqual(cfg.preload_models, ["english", "multilingual"])
        self.assertEqual(cfg.max_loaded, 3)
        self.assertEqual(cfg.device, "cpu")
        self.assertTrue(cfg.auto_task_detection)
        self.assertEqual(cfg.api_key, "secret-token")
        self.assertEqual(cfg.cors_origins, ["https://app.example.com", "http://localhost:3000"])
        self.assertEqual(cfg.log_level, "DEBUG")

    def test_project_lang_and_local_model_paths(self):
        env = {
            "LAYA_PROJECT_LANG": "fa",
            "LAYA_MULTILINGUAL_PATH": "/tmp/models/multilingual",
            "LAYA_ENGLISH_PATH": "/tmp/models/english",
        }
        with patch.dict(os.environ, env, clear=True):
            cfg = Settings.from_env()
        self.assertEqual(cfg.project_lang, "fa")
        self.assertEqual(cfg.default_model, "multilingual")
        self.assertEqual(
            cfg.model_overrides(),
            {
                "multilingual": "/tmp/models/multilingual",
                "english": "/tmp/models/english",
            },
        )


class TestSchemas(unittest.TestCase):
    def test_valid_prediction_request_all_state_and_question_types(self):
        for state in ("simple text", {"title": "خطا"}, [{"role": "user", "content": "hi"}]):
            req = PredictionRequest(
                state=state,
                questions={
                    "q_noul": {"type": "noul", "instructions": "Is urgent?"},
                    "q_choice": {
                        "type": "choice",
                        "instructions": "Which team?",
                        "criteria": {"fe": "UI", "be": "API"},
                    },
                    "q_score": {
                        "type": "score",
                        "instructions": "Severity?",
                        "criteria": ["low", "medium", "high"],
                    },
                },
            )
            self.assertIsNone(req.model)
            serialized = serialize_questions(req.questions)
            self.assertEqual(serialized["q_choice"]["type"], "choice")
            self.assertEqual(serialized["q_score"]["criteria"], ["low", "medium", "high"])

    def test_rejects_empty_states(self):
        valid_q = {"q": {"type": "noul", "instructions": "ok?"}}
        for bad_state in ("", "   ", {}, []):
            with self.subTest(bad_state=bad_state):
                with self.assertRaises(ValidationError):
                    PredictionRequest(state=bad_state, questions=valid_q)

    def test_rejects_invalid_question_types_and_criteria(self):
        with self.assertRaises(ValidationError):
            PredictionRequest(state="hi", questions={"q": {"type": "invalid", "instructions": "x"}})

        with self.assertRaises(ValidationError):
            PredictionRequest(state="hi", questions={"q": {"type": "noul", "instructions": "   "}})

        with self.assertRaises(ValidationError):
            PredictionRequest(
                state="hi",
                questions={
                    "q": {"type": "noul", "instructions": "ok?", "criteria": {"yes": "bad key"}}
                },
            )

        with self.assertRaises(ValidationError):
            PredictionRequest(
                state="hi",
                questions={
                    "q": {
                        "type": "noul",
                        "instructions": "ok?",
                        "labels": {"true": "yes", "false": "yes"},
                    }
                },
            )

        with self.assertRaises(ValidationError):
            PredictionRequest(
                state="hi",
                questions={"q": {"type": "choice", "instructions": "pick", "criteria": {}}},
            )

        with self.assertRaises(ValidationError):
            PredictionRequest(
                state="hi",
                questions={"q": {"type": "score", "instructions": "rate", "criteria": []}},
            )

        with self.assertRaises(ValidationError):
            PredictionRequest(state="hi", questions={})

    def test_rejects_bad_lengths_and_extra_fields(self):
        valid_q = {"q": {"type": "noul", "instructions": "ok?"}}
        with self.assertRaises(ValidationError):
            PredictionRequest(state="hi", questions=valid_q, max_len=128, head_max_len=128)

        with self.assertRaises(ValidationError):
            RouteRequest(state="hi", unexpected_field=123)

        with self.assertRaises(ValidationError):
            BatchPredictionRequest(requests=[])

    def test_decide_request_accepts_schema_alias(self):
        req = DecideRequest.model_validate(
            {
                "state": "hello",
                "schema": {"type": "object", "properties": {"urgent": {"type": "boolean"}}},
            }
        )
        self.assertEqual(req.json_schema["type"], "object")
        self.assertTrue(req.return_details)


if __name__ == "__main__":
    unittest.main()
