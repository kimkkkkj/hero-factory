"""backend만 부를 수 있도록 내부 키(X-Internal-Key)를 확인한다."""
from __future__ import annotations

import hmac

from fastapi import Depends, Header, HTTPException

from app.config import Settings, get_settings


def require_internal_key(
    x_internal_key: str | None = Header(default=None),
    settings: Settings = Depends(get_settings),
) -> None:
    if not x_internal_key or not hmac.compare_digest(x_internal_key, settings.internal_key):
        raise HTTPException(
            status_code=401,
            detail={"code": "UNAUTHORIZED", "message": "내부 키가 올바르지 않습니다."},
        )
