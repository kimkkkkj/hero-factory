from __future__ import annotations

from fastapi import APIRouter

from app.providers import provider_status

router = APIRouter()


@router.get("/health")
def health() -> dict:
    """사용 중인 provider와 모델 이름. (compose 내부 네트워크에서만 접근 가능)"""
    return {"status": "ok", **provider_status()}
