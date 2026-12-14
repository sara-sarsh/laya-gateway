"""Production-ready FastAPI wrapper for the Laya System 1 decision engine."""
from __future__ import annotations

from contextlib import asynccontextmanager
from dataclasses import asdict
import logging
import secrets
import time
from typing import Any, Dict, List, Optional, Tuple

from fastapi import Depends, FastAPI, Header, HTTPException, Request, status
from fastapi.middleware.cors import CORSMiddleware
import laya
import uvicorn

from config import Settings
from schemas import (
    BatchPredictionRequest,
    BatchRouteRequest,
    DecideRequest,
    PredictionRequest,
    RouteRequest,
    serialize_questions,
)

logger = logging.getLogger("laya.server")


def _configure_logging(level: str) -> None:
    logging.basicConfig(
        level=getattr(logging, level, logging.INFO),
        format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
    )


def _build_router(settings: Settings) -> laya.Router:
    overrides = settings.model_overrides()
    router = laya.Router(
        models=overrides or None,
        device=settings.device,
        max_loaded=settings.max_loaded,
        default=settings.default_model,
        auto_task_detection=settings.auto_task_detection,
        preload=False,
    )
    if settings.preload:
        logger.info("Preloading Laya checkpoints: %s", settings.preload_models or "all")
        router.preload(settings.preload_models)
    return router


def _read_loaded_models(router_obj: Any) -> Tuple[List[str], bool]:
    """Read loaded checkpoint names without blocking when a model download holds `_lock`."""
    lock = getattr(router_obj, "_lock", None)
    if lock is not None and hasattr(lock, "acquire"):
        if not lock.acquire(blocking=False):
            return list(getattr(router_obj, "_order", [])), True
        try:
            return list(router_obj.loaded), False
        finally:
            lock.release()
    return list(router_obj.loaded), False


def _map_runtime_error(exc: Exception) -> HTTPException:
    if isinstance(exc, (ValueError, TypeError)):
        return HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
    if isinstance(exc, (FileNotFoundError, OSError)):
        return HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Model weights unavailable: {exc}",
        )
    logger.exception("Unexpected error during Laya execution")
    return HTTPException(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        detail="Internal inference error",
    )


def create_app(
    settings: Optional[Settings] = None,
    router_instance: Optional[laya.Router] = None,
) -> FastAPI:
    """Create and configure the FastAPI application."""
    cfg = settings or Settings.from_env()
    _configure_logging(cfg.log_level)

    @asynccontextmanager
    async def lifespan(application: FastAPI):
        application.state.started_at = time.monotonic()
        owns_router = router_instance is None
        if router_instance is not None:
            application.state.router = router_instance
        else:
            logger.info(
                "Initializing Laya Router (default=%s, max_loaded=%d, preload=%s)",
                cfg.default_model,
                cfg.max_loaded,
                cfg.preload,
            )
            application.state.router = _build_router(cfg)
            logger.info("Laya Router ready")
        try:
            yield
        finally:
            router_obj = getattr(application.state, "router", None)
            if owns_router and router_obj is not None:
                logger.info("Shutting down Laya Router and releasing loaded models")
                router_obj.unload()

    application = FastAPI(
        title="Laya Decision Service",
        description="High-speed Single-Pass Typed Decision API powered by Laya",
        version="3.2.0",
        lifespan=lifespan,
    )
    application.state.settings = cfg

    if cfg.cors_origins:
        application.add_middleware(
            CORSMiddleware,
            allow_origins=cfg.cors_origins,
            allow_credentials=False,
            allow_methods=["*"],
            allow_headers=["*"],
        )

    @application.middleware("http")
    async def timing_middleware(request: Request, call_next):
        start = time.perf_counter()
        response = await call_next(request)
        elapsed_ms = (time.perf_counter() - start) * 1000.0
        response.headers["X-Process-Time-Ms"] = f"{elapsed_ms:.2f}"
        return response

    def get_router(request: Request) -> laya.Router:
        router_obj = getattr(request.app.state, "router", None)
        if router_obj is None:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Router not initialized",
            )
        return router_obj

    def verify_api_key(
        x_api_key: Optional[str] = Header(default=None),
        authorization: Optional[str] = Header(default=None),
    ) -> None:
        if not cfg.api_key:
            return
        token = x_api_key
        if token is None and authorization and authorization.lower().startswith("bearer "):
            token = authorization[7:].strip()
        if not token or not secrets.compare_digest(token, cfg.api_key):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or missing API key",
            )

    @application.get("/health")
    def health_check(request: Request) -> Dict[str, Any]:
        router_obj = getattr(request.app.state, "router", None)
        started_at = getattr(request.app.state, "started_at", None)
        uptime = round(time.monotonic() - started_at, 2) if started_at is not None else 0.0
        loaded_models, model_loading = (
            _read_loaded_models(router_obj) if router_obj is not None else ([], False)
        )
        return {
            "status": "ok" if router_obj is not None else "initializing",
            "service": "laya-local-decision-api",
            "laya_version": laya.__version__,
            "ready": router_obj is not None,
            "model_loading": model_loading,
            "loaded_models": loaded_models,
            "default_model": router_obj.default if router_obj is not None else cfg.default_model,
            "project_lang": cfg.project_lang,
            "uptime_seconds": uptime,
        }

    @application.get("/models", dependencies=[Depends(verify_api_key)])
    def list_models(router_obj: laya.Router = Depends(get_router)) -> Dict[str, Any]:
        available = {
            name: (f"{repo}/{sub}" if sub else repo)
            for name, (repo, sub) in (
                (k, v if isinstance(v, tuple) else (v, None))
                for k, v in router_obj.models.items()
            )
        }
        return {
            "default_model": router_obj.default,
            "project_lang": cfg.project_lang,
            "max_loaded": router_obj.max_loaded,
            "auto_task_detection": router_obj.auto_task_detection,
            "loaded": router_obj.loaded,
            "available": available,
        }

    @application.post("/route", dependencies=[Depends(verify_api_key)])
    def route_decision(
        req: RouteRequest,
        router_obj: laya.Router = Depends(get_router),
    ) -> Dict[str, Any]:
        questions_dict = serialize_questions(req.questions) if req.questions else None
        try:
            decision = router_obj.route(
                req.state,
                questions=questions_dict,
                model=req.model,
                task=req.task,
                lang=req.lang,
            )
            return {"status": "success", "routing": dict(decision)}
        except Exception as exc:
            raise _map_runtime_error(exc) from exc

    @application.post("/route/batch", dependencies=[Depends(verify_api_key)])
    def route_batch(
        req: BatchRouteRequest,
        router_obj: laya.Router = Depends(get_router),
    ) -> Dict[str, Any]:
        payload: List[Dict[str, Any]] = [
            {
                "state": item.state,
                "questions": serialize_questions(item.questions) if item.questions else {},
                "model": item.model,
                "task": item.task,
                "lang": item.lang,
            }
            for item in req.requests
        ]
        try:
            decisions = router_obj.route_batch(payload)
            return {"status": "success", "routing": [dict(d) for d in decisions]}
        except Exception as exc:
            raise _map_runtime_error(exc) from exc

    @application.post("/predict", dependencies=[Depends(verify_api_key)])
    def predict_decision(
        req: PredictionRequest,
        router_obj: laya.Router = Depends(get_router),
    ) -> Dict[str, Any]:
        questions_dict = serialize_questions(req.questions)
        try:
            result = router_obj.predict(
                req.state,
                questions_dict,
                model=req.model,
                task=req.task,
                lang=req.lang,
                max_len=req.max_len,
                head_max_len=req.head_max_len,
            )
            return {"status": "success", "result": result}
        except Exception as exc:
            raise _map_runtime_error(exc) from exc

    @application.post("/predict/batch", dependencies=[Depends(verify_api_key)])
    def predict_batch(
        req: BatchPredictionRequest,
        router_obj: laya.Router = Depends(get_router),
    ) -> Dict[str, Any]:
        payload: List[Dict[str, Any]] = [
            {
                "state": item.state,
                "questions": serialize_questions(item.questions),
                "model": item.model,
                "task": item.task,
                "lang": item.lang,
            }
            for item in req.requests
        ]
        try:
            results = router_obj.predict_batch(payload, batch_size=req.batch_size)
            return {"status": "success", "results": results}
        except Exception as exc:
            raise _map_runtime_error(exc) from exc

    @application.post("/decide", dependencies=[Depends(verify_api_key)])
    def decide_structured(
        req: DecideRequest,
        router_obj: laya.Router = Depends(get_router),
    ) -> Dict[str, Any]:
        try:
            outcome = router_obj.decide(
                req.state,
                schema=req.json_schema,
                model=req.model,
                task=req.task,
                lang=req.lang,
                return_details=req.return_details,
            )
            payload = asdict(outcome) if req.return_details else {"values": outcome}
            return {"status": "success", "result": payload}
        except Exception as exc:
            raise _map_runtime_error(exc) from exc

    return application


app = create_app()

if __name__ == "__main__":
    runtime_settings = Settings.from_env()
    uvicorn.run(
        "server:app",
        host=runtime_settings.host,
        port=runtime_settings.port,
        reload=False,
    )
