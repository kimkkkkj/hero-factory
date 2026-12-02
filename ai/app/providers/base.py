from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass

from app.schemas.generate import GenerateRequest, Mode


@dataclass
class GeneratedImage:
    png: bytes
    width: int
    height: int
    model: str | None = None


class ProviderError(Exception):
    """사용자에게 그대로 보여줄 한국어 메시지를 담는 예외."""

    def __init__(self, code: str, message: str, status: int = 502):
        super().__init__(message)
        self.code = code
        self.message = message
        self.status = status


class ImageProvider(ABC):
    name: str = "base"

    @abstractmethod
    def generate(self, req: GenerateRequest, sketch: bytes | None) -> GeneratedImage: ...

    @abstractmethod
    def recommend(self, prompt: str, mode: Mode) -> list[str]: ...

    def info(self) -> dict:
        return {"provider": self.name}
