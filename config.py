"""Runtime configuration for the Laya local decision service."""
from __future__ import annotations

import os
from dataclasses import dataclass
from typing import Dict, List, Optional


def _parse_bool(value: Optional[str], default: bool = False) -> bool:
    if value is None:
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


def _parse_csv(value: Optional[str], default: List[str]) -> List[str]:
    if not value or not value.strip():
        return list(default)
    return [item.strip() for item in value.split(",") if item.strip()]


def _parse_int(value: Optional[str], default: int, minimum: int = 1) -> int:
    if value is None or not value.strip():
        return default
    parsed = int(value.strip())
    return max(minimum, parsed)


def _resolve_default_model(project_lang: str, explicit_default: Optional[str]) -> str:
    if explicit_default and explicit_default.strip():
        return explicit_default.strip()
    lang_key = project_lang.strip().lower()
    if lang_key in {"fa", "persian", "ar", "multilingual", "multi", "non-en"}:
        return "multilingual"
    if lang_key in {"typed-decisions", "typed_decisions", "typed"}:
        return "typed-decisions"
    return "english"


@dataclass(frozen=True)
class Settings:
    """Environment-driven settings for the Laya FastAPI service."""

    host: str = "127.0.0.1"
    port: int = 8100
    project_lang: str = "auto"
    default_model: str = "english"
    preload: bool = False
    preload_models: Optional[List[str]] = None
    max_loaded: int = 2
    device: Optional[str] = None
    auto_task_detection: bool = False
    api_key: Optional[str] = None
    cors_origins: Optional[List[str]] = None
    log_level: str = "INFO"
    multilingual_model_path: Optional[str] = None
    english_model_path: Optional[str] = None
    typed_decisions_model_path: Optional[str] = None

    def model_overrides(self) -> Dict[str, str]:
        """Return local directory/repo overrides for Laya checkpoints."""
        overrides: Dict[str, str] = {}
        if self.multilingual_model_path:
            overrides["multilingual"] = self.multilingual_model_path
        if self.english_model_path:
            overrides["english"] = self.english_model_path
        if self.typed_decisions_model_path:
            overrides["typed-decisions"] = self.typed_decisions_model_path
        return overrides

    @classmethod
    def from_env(cls) -> "Settings":
        """Build settings from LAYA_* environment variables."""
        preload_list_raw = os.getenv("LAYA_PRELOAD_MODELS")
        preload_models = (
            _parse_csv(preload_list_raw, []) if preload_list_raw and preload_list_raw.strip() else None
        )
        cors_raw = os.getenv("LAYA_CORS_ORIGINS")
        cors_origins = _parse_csv(cors_raw, []) if cors_raw is not None else ["*"]

        project_lang = os.getenv("LAYA_PROJECT_LANG", "auto").strip() or "auto"
        explicit_default = os.getenv("LAYA_DEFAULT_MODEL")
        default_model = _resolve_default_model(project_lang, explicit_default)

        return cls(
            host=os.getenv("LAYA_HOST", "127.0.0.1"),
            port=_parse_int(os.getenv("LAYA_PORT"), 8100, minimum=1),
            project_lang=project_lang,
            default_model=default_model,
            preload=_parse_bool(os.getenv("LAYA_PRELOAD"), False),
            preload_models=preload_models,
            max_loaded=_parse_int(os.getenv("LAYA_MAX_LOADED"), 2, minimum=1),
            device=os.getenv("LAYA_DEVICE") or None,
            auto_task_detection=_parse_bool(os.getenv("LAYA_AUTO_TASK_DETECTION"), False),
            api_key=os.getenv("LAYA_API_KEY") or None,
            cors_origins=cors_origins,
            log_level=os.getenv("LAYA_LOG_LEVEL", "INFO").upper(),
            multilingual_model_path=(os.getenv("LAYA_MULTILINGUAL_PATH") or "").strip() or None,
            english_model_path=(os.getenv("LAYA_ENGLISH_PATH") or "").strip() or None,
            typed_decisions_model_path=(os.getenv("LAYA_TYPED_DECISIONS_PATH") or "").strip() or None,
        )
