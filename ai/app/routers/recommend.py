from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from fastapi.concurrency import run_in_threadpool

from app.providers import ImageProvider, ProviderError, get_provider
from app.schemas import RecommendRequest, RecommendResponse
from app.security import require_internal_key

router = APIRouter(dependencies=[Depends(require_internal_key)])


@router.post("/recommend", response_model=RecommendResponse)
async def recommend(req: RecommendRequest, provider: ImageProvider = Depends(get_provider)) -> RecommendResponse:
    try:
        suggestions = await run_in_threadpool(provider.recommend, req.prompt, req.mode)
    except ProviderError as e:
        raise HTTPException(e.status, {"code": e.code, "message": e.message}) from e
    return RecommendResponse(suggestions=suggestions[:3], provider=provider.name)
