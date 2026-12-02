"""환경변수 기반 설정. 모델 이름은 코드에 박지 않고 여기서만 읽는다."""
from __future__ import annotations

import os
from dataclasses import dataclass, field


def _env(name: str, default: str = "") -> str:
    value = os.environ.get(name)
    return default if value is None or value.strip() == "" else value.strip()


@dataclass(frozen=True)
class Settings:
    provider: str = field(default_factory=lambda: _env("AI_PROVIDER", "mock").lower())
    internal_key: str = field(default_factory=lambda: _env("AI_INTERNAL_KEY", "local-internal-key"))
    gemini_api_key: str = field(default_factory=lambda: _env("GEMINI_API_KEY"))
    # 2026-12 공식 문서 기준 Stable 모델. 바꾸려면 환경변수만 수정한다.
    gemini_image_model: str = field(default_factory=lambda: _env("GEMINI_IMAGE_MODEL", "gemini-3.1-flash-image"))
    gemini_text_model: str = field(default_factory=lambda: _env("GEMINI_TEXT_MODEL", "gemini-3.5-flash-lite"))
    gemini_timeout_seconds: int = field(default_factory=lambda: int(_env("GEMINI_TIMEOUT_SECONDS", "90")))
    max_sketch_bytes: int = 6 * 1024 * 1024
    mock_font_path: str = field(default_factory=lambda: _env("MOCK_FONT_PATH"))


def get_settings() -> Settings:
    return Settings()
