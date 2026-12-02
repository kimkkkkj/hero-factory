from __future__ import annotations

import base64
import binascii
import logging
import time

from fastapi import APIRouter, Depends, HTTPException
from fastapi.concurrency import run_in_threadpool

from app.config import Settings, get_settings
from app.providers import ImageProvider, ProviderError, get_provider
from app.schemas import GenerateRequest, GenerateResponse
from app.security import require_internal_key

log = logging.getLogger(__name__)
router = APIRouter(dependencies=[Depends(require_internal_key)])


def _decode_sketch(data: str | None, settings: Settings) -> bytes | None:
    if not data:
        return None
    try:
        raw = base64.b64decode(data, validate=True)
    except (binascii.Error, ValueError) as exc:
        raise HTTPException(400, {"code": "BAD_SKETCH", "message": "스케치 이미지 형식이 올바르지 않아요."}) from exc
    if len(raw) > settings.max_sketch_bytes:
        raise HTTPException(413, {"code": "SKETCH_TOO_LARGE", "message": "스케치 이미지가 너무 커요."})
    if not raw.startswith(b"\x89PNG"):
        raise HTTPException(400, {"code": "BAD_SKETCH", "message": "스케치는 PNG로 보내 주세요."})
    return raw


@router.post("/generate", response_model=GenerateResponse)
async def generate(
    req: GenerateRequest,
    provider: ImageProvider = Depends(get_provider),
    settings: Settings = Depends(get_settings),
) -> GenerateResponse:
    sketch = _decode_sketch(req.sketch_base64, settings)
    started = time.perf_counter()
    try:
        result = await run_in_threadpool(provider.generate, req, sketch)
    except ProviderError as e:
        raise HTTPException(e.status, {"code": e.code, "message": e.message}) from e
    log.info("generate mode=%s provider=%s %.0fms", req.mode.value, provider.name, (time.perf_counter() - started) * 1000)
    return GenerateResponse(
        image_base64=base64.b64encode(result.png).decode("ascii"),
        width=result.width,
        height=result.height,
        provider=provider.name,
        model=result.model,
    )
