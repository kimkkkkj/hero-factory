from __future__ import annotations

from pydantic import BaseModel, Field

from app.schemas.generate import Mode


class RecommendRequest(BaseModel):
    prompt: str = Field(default="", max_length=500)
    mode: Mode = Mode.OBJECT


class RecommendResponse(BaseModel):
    suggestions: list[str]
    provider: str
