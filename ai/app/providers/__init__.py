from __future__ import annotations

import logging
from functools import lru_cache

from app.config import get_settings
from app.providers.base import GeneratedImage, ImageProvider, ProviderError
from app.providers.mock import MockProvider

log = logging.getLogger(__name__)

__all__ = ["GeneratedImage", "ImageProvider", "ProviderError", "get_provider", "provider_status"]

_fallback_reason: str | None = None


@lru_cache
def get_provider() -> ImageProvider:
    """AI_PROVIDER=gemini 이고 키가 있으면 Gemini, 아니면 Mock. 키 없이 gemini를 고르면 경고 후 Mock."""
    global _fallback_reason
    settings = get_settings()
    if settings.provider == "gemini":
        if not settings.gemini_api_key:
            _fallback_reason = "AI_PROVIDER=gemini 이지만 GEMINI_API_KEY가 없어 mock을 사용합니다."
            log.warning(_fallback_reason)
            return MockProvider()
        from app.providers.gemini import GeminiProvider

        return GeminiProvider(settings)
    return MockProvider()


def provider_status() -> dict:
    info = get_provider().info()
    if _fallback_reason:
        info["fallback_reason"] = _fallback_reason
    return info
