"""Reusable Python client SDK for the Laya local decision service."""
from __future__ import annotations

import os
from typing import Any, Dict, List, Optional, Sequence, Type, Union
from urllib.parse import urlparse

import httpx
from pydantic import BaseModel

StateInput = Union[str, Dict[str, Any], List[Any]]


def _is_loopback_url(url: str) -> bool:
    host = (urlparse(url).hostname or "").strip().lower()
    return host in {"127.0.0.1", "localhost", "::1"} or host.startswith("127.")


def _resolve_client_name(client_name: Optional[str]) -> str:
    if client_name and client_name.strip():
        return client_name.strip()
    env_name = os.getenv("LAYA_CLIENT_NAME", "").strip()
    if env_name:
        return env_name
    cwd_name = os.path.basename(os.getcwd())
    return cwd_name or "python-client"


class LayaClientError(RuntimeError):
    """Raised when the Laya service returns an error response or is unreachable."""

    def __init__(self, message: str, status_code: Optional[int] = None, detail: Any = None):
        super().__init__(message)
        self.status_code = status_code
        self.detail = detail


class LayaClient:
    """HTTP client for calling the Laya Decision Service from any Python project."""

    def __init__(
        self,
        base_url: str = "http://127.0.0.1:8100",
        api_key: Optional[str] = None,
        timeout: float = 30.0,
        max_retries: int = 2,
        client: Optional[httpx.Client] = None,
        client_name: Optional[str] = None,
        trust_env: Optional[bool] = None,
    ):
        self.base_url = base_url.rstrip("/")
        self.client_name = _resolve_client_name(client_name)
        self._owns_client = client is None
        headers: Dict[str, str] = {"X-Client-Name": self.client_name}
        if api_key:
            headers["X-API-Key"] = api_key
        if client is not None:
            self.client = client
            self.client.headers["X-Client-Name"] = self.client_name
            if api_key:
                self.client.headers["X-API-Key"] = api_key
        else:
            effective_trust_env = (not _is_loopback_url(self.base_url)) if trust_env is None else trust_env
            transport = httpx.HTTPTransport(retries=max(0, max_retries))
            self.client = httpx.Client(
                base_url=self.base_url,
                headers=headers,
                timeout=timeout,
                transport=transport,
                trust_env=effective_trust_env,
            )

    def close(self) -> None:
        if self._owns_client:
            self.client.close()

    def __enter__(self) -> "LayaClient":
        return self

    def __exit__(self, exc_type, exc_val, exc_tb) -> None:
        self.close()

    def _request(self, method: str, path: str, json_body: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        # Support both httpx.Client(base_url=...) and Starlette/FastAPI TestClient
        url = path if self.client.base_url else f"{self.base_url}{path}"
        try:
            resp = self.client.request(method, url, json=json_body)
        except httpx.HTTPError as exc:
            raise LayaClientError(f"Failed to connect to Laya server at {self.base_url}{path}: {exc}") from exc

        try:
            data = resp.json()
        except ValueError:
            data = resp.text

        if not resp.is_success:
            detail = data.get("detail", data) if isinstance(data, dict) else data
            raise LayaClientError(
                f"Laya server error ({resp.status_code}) on {path}: {detail}",
                status_code=resp.status_code,
                detail=detail,
            )

        if not isinstance(data, dict):
            raise LayaClientError(f"Unexpected non-object JSON response from {path}: {type(data).__name__}")
        return data

    def health(self) -> Dict[str, Any]:
        """Check server health and currently loaded checkpoints."""
        return self._request("GET", "/health")

    def models(self) -> Dict[str, Any]:
        """Return available checkpoints, default routing target, and loaded models."""
        return self._request("GET", "/models")

    def route(
        self,
        state: StateInput,
        questions: Optional[Dict[str, Dict[str, Any]]] = None,
        *,
        model: Optional[str] = None,
        task: Optional[str] = None,
        lang: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Inspect which checkpoint Laya would select without running inference."""
        payload: Dict[str, Any] = {"state": state}
        if questions is not None:
            payload["questions"] = questions
        if model is not None:
            payload["model"] = model
        if task is not None:
            payload["task"] = task
        if lang is not None:
            payload["lang"] = lang
        return self._request("POST", "/route", payload)["routing"]

    def route_batch(self, requests_list: Sequence[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """Dry-run routing for multiple requests."""
        return self._request("POST", "/route/batch", {"requests": list(requests_list)})["routing"]

    def predict(
        self,
        state: StateInput,
        questions: Dict[str, Dict[str, Any]],
        *,
        model: Optional[str] = None,
        task: Optional[str] = None,
        lang: Optional[str] = None,
        max_len: Optional[int] = None,
        head_max_len: Optional[int] = None,
    ) -> Dict[str, Any]:
        """Evaluate typed questions against a single state."""
        payload: Dict[str, Any] = {"state": state, "questions": questions}
        if model is not None:
            payload["model"] = model
        if task is not None:
            payload["task"] = task
        if lang is not None:
            payload["lang"] = lang
        if max_len is not None:
            payload["max_len"] = max_len
        if head_max_len is not None:
            payload["head_max_len"] = head_max_len
        return self._request("POST", "/predict", payload)["result"]

    def predict_batch(
        self,
        requests_list: Sequence[Dict[str, Any]],
        *,
        batch_size: Optional[int] = None,
    ) -> List[Dict[str, Any]]:
        """Evaluate a batch of heterogeneous decision requests."""
        payload: Dict[str, Any] = {"requests": list(requests_list)}
        if batch_size is not None:
            payload["batch_size"] = batch_size
        return self._request("POST", "/predict/batch", payload)["results"]

    def decide(
        self,
        state: StateInput,
        schema: Union[Dict[str, Any], Type[BaseModel]],
        *,
        model: Optional[str] = None,
        task: Optional[str] = None,
        lang: Optional[str] = None,
        return_details: bool = True,
    ) -> Dict[str, Any]:
        """Run schema-driven decisions using a JSON Schema dict or Pydantic model class."""
        if isinstance(schema, type) and issubclass(schema, BaseModel):
            json_schema = schema.model_json_schema()
        elif isinstance(schema, dict):
            json_schema = schema
        else:
            raise TypeError(
                f"schema must be a JSON schema dict or Pydantic BaseModel subclass, got {type(schema).__name__}"
            )

        payload: Dict[str, Any] = {
            "state": state,
            "schema": json_schema,
            "return_details": return_details,
        }
        if model is not None:
            payload["model"] = model
        if task is not None:
            payload["task"] = task
        if lang is not None:
            payload["lang"] = lang
        return self._request("POST", "/decide", payload)["result"]
