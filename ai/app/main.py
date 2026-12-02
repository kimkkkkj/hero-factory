"""HERO FACTORY AI 서버.

이미지 생성과 프롬프트 추천만 담당한다. DB에 접근하지 않으며, backend가 내부 키로만 호출한다.
실행: uvicorn app.main:app --port 8000
"""
from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from app.providers import provider_status
from app.routers import generate, health, recommend

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")


@asynccontextmanager
async def lifespan(_: FastAPI):
    logging.getLogger("app").info("AI provider: %s", provider_status())
    yield


app = FastAPI(title="HERO FACTORY AI", version="1.0.0", docs_url="/docs", redoc_url=None, lifespan=lifespan)
app.include_router(health.router)
app.include_router(generate.router)
app.include_router(recommend.router)


@app.exception_handler(RequestValidationError)
async def validation_error(_: Request, exc: RequestValidationError) -> JSONResponse:
    fields = [".".join(str(p) for p in e.get("loc", [])) for e in exc.errors()][:3]
    return JSONResponse(
        status_code=422,
        content={"detail": {"code": "VALIDATION", "message": "요청 값이 올바르지 않아요.", "fields": fields}},
    )
