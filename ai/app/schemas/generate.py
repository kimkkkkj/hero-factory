from __future__ import annotations

from enum import Enum
from typing import Any

from pydantic import BaseModel, Field, field_validator

STYLES = {"pixel", "cartoon", "dark_fantasy", "chibi", "watercolor", "cel_shading"}
ACTIONS = {"walk", "run", "attack", "jump", "idle"}


class Mode(str, Enum):
    OBJECT = "object"
    SPRITE = "sprite"
    UI = "ui"
    ANIMATION = "animation"


class GenerateRequest(BaseModel):
    mode: Mode
    prompt: str = Field(default="", max_length=500)
    style: str | None = None
    style_level: int = Field(default=50, ge=0, le=100)
    seed: int = Field(default=0, ge=0)
    sketch_base64: str | None = None
    options: dict[str, Any] = Field(default_factory=dict)

    @field_validator("style")
    @classmethod
    def _style(cls, v: str | None) -> str | None:
        if v in (None, "", "none"):
            return None
        if v not in STYLES:
            raise ValueError("지원하지 않는 스타일입니다.")
        return v

    def grid(self) -> tuple[int, int]:
        """시트형 결과의 (cols, rows)."""
        if self.mode == Mode.SPRITE:
            cols = int(self.options.get("cols", 4))
            rows = int(self.options.get("rows", 4))
            return max(2, min(6, cols)), max(1, min(6, rows))
        if self.mode == Mode.ANIMATION:
            frames = int(self.options.get("frames", 8))
            frames = frames if frames in (4, 8) else 8
            return 4, frames // 4
        return 1, 1

    def action(self) -> str:
        a = str(self.options.get("action", "walk"))
        return a if a in ACTIONS else "walk"


class GenerateResponse(BaseModel):
    image_base64: str
    mime_type: str = "image/png"
    width: int
    height: int
    provider: str
    model: str | None = None
