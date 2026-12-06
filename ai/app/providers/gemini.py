"""Gemini API provider (공식 google-genai SDK).

AI_PROVIDER=gemini 이고 GEMINI_API_KEY가 있을 때만 쓰인다. 모델 이름은 설정값(GEMINI_IMAGE_MODEL / GEMINI_TEXT_MODEL).
요청 형식은 tests/test_gemini.py 에서 가짜 클라이언트로 검증한다.
"""
from __future__ import annotations

import io
import json
import logging
import re
from typing import Any

from PIL import Image

from app.config import Settings
from app.prompts import build_generate_prompt, build_recommend_prompt
from app.providers.base import GeneratedImage, ImageProvider, ProviderError
from app.schemas.generate import GenerateRequest, Mode

log = logging.getLogger(__name__)

ASPECT = {Mode.OBJECT: "1:1", Mode.SPRITE: "1:1", Mode.UI: "4:3"}


# Gemini 이미지가 받는 비율들
RATIOS = ["1:1", "2:3", "3:2", "3:4", "4:3", "4:5", "5:4", "9:16", "16:9", "21:9"]


def _nearest_ratio(w: int, h: int) -> str:
    """그림의 가로 · 세로 비에 가장 가까운 지원 비율"""
    import math

    target = math.log(w / h)
    return min(RATIOS, key=lambda r: abs(math.log(int(r.split(":")[0]) / int(r.split(":")[1])) - target))


def _aspect(req: GenerateRequest, sketch: bytes | None = None) -> str:
    # UI 는 스케치를 그대로 옮기므로, 그린 범위의 모양(가로로 긴 HUD, 세로 패널 등)을 따른다
    if req.mode == Mode.UI and sketch is not None:
        try:
            with Image.open(io.BytesIO(sketch)) as im:
                return _nearest_ratio(*im.size)
        except Exception:  # noqa: BLE001 - 못 읽으면 기본 비율
            pass
    if req.mode == Mode.ANIMATION:
        cols, rows = req.grid()
        return "1:1" if cols == rows else ("4:1" if rows == 1 else "16:9")
    if req.mode == Mode.SPRITE:
        cols, rows = req.grid()
        if cols == rows:
            return "1:1"
        return "16:9" if cols > rows else "9:16"
    return ASPECT[req.mode]


class GeminiProvider(ImageProvider):
    name = "gemini"

    def __init__(self, settings: Settings, client: Any | None = None):
        self.settings = settings
        if client is None:
            from google import genai
            from google.genai import types as _types  # noqa: F401  (SDK 존재 확인)

            client = genai.Client(
                api_key=settings.gemini_api_key,
                http_options={"timeout": settings.gemini_timeout_seconds * 1000},
            )
        self.client = client

    def info(self) -> dict:
        return {
            "provider": self.name,
            "image_model": self.settings.gemini_image_model,
            "text_model": self.settings.gemini_text_model,
        }

    # ---------- 이미지 ----------
    def build_image_request(self, req: GenerateRequest, sketch: bytes | None) -> dict:
        """generate_content 호출 인자. 테스트에서 형식을 검증할 수 있게 분리했다."""
        from google.genai import types

        contents: list[Any] = [build_generate_prompt(req, has_reference=sketch is not None)]
        if sketch is not None:
            contents.append(types.Part.from_bytes(data=sketch, mime_type="image/png"))
        config = types.GenerateContentConfig(
            response_modalities=["IMAGE"],
            image_config=types.ImageConfig(aspect_ratio=_aspect(req, sketch)),
            seed=req.seed % 2_147_483_647,
            temperature=0.4 + req.style_level / 250,
        )
        return {"model": self.settings.gemini_image_model, "contents": contents, "config": config}

    def generate(self, req: GenerateRequest, sketch: bytes | None) -> GeneratedImage:
        kwargs = self.build_image_request(req, sketch)
        try:
            response = self.client.models.generate_content(**kwargs)
        except Exception as exc:  # noqa: BLE001
            raise self._translate(exc) from exc

        data = _first_image(response)
        if data is None:
            reason = _block_reason(response)
            if reason:
                raise ProviderError("BLOCKED", "요청한 내용으로는 이미지를 만들 수 없어요. 설명을 바꿔 다시 시도해 주세요.", 422)
            raise ProviderError("EMPTY", "AI가 이미지를 돌려주지 않았어요. 설명을 조금 바꿔 다시 시도해 주세요.", 502)
        try:
            img = Image.open(io.BytesIO(data))
            img.load()
            buf = io.BytesIO()
            img.save(buf, format="PNG")
        except Exception as exc:  # noqa: BLE001
            raise ProviderError("BAD_IMAGE", "AI가 올바르지 않은 이미지를 돌려줬어요. 다시 시도해 주세요.", 502) from exc
        return GeneratedImage(png=buf.getvalue(), width=img.width, height=img.height, model=self.settings.gemini_image_model)

    # ---------- 추천 ----------
    def build_text_request(self, prompt: str, mode: Mode) -> dict:
        from google.genai import types

        return {
            "model": self.settings.gemini_text_model,
            "contents": build_recommend_prompt(prompt, mode),
            "config": types.GenerateContentConfig(temperature=0.9, response_mime_type="application/json"),
        }

    def recommend(self, prompt: str, mode: Mode) -> list[str]:
        try:
            response = self.client.models.generate_content(**self.build_text_request(prompt, mode))
        except Exception as exc:  # noqa: BLE001
            raise self._translate(exc) from exc
        return parse_suggestions(getattr(response, "text", "") or "")

    @staticmethod
    def _translate(exc: Exception) -> ProviderError:
        msg = str(exc)
        code = getattr(exc, "code", None) or getattr(exc, "status_code", None)
        log.warning("Gemini call failed: %s", msg[:300])
        if code == 429 or "RESOURCE_EXHAUSTED" in msg:
            return ProviderError("QUOTA", "AI 사용량이 많아 잠시 쉬고 있어요. 잠시 후 다시 시도해 주세요.", 429)
        if code in (401, 403) or "API_KEY" in msg.upper():
            return ProviderError("AUTH", "AI 서버 설정에 문제가 있어요. 관리자에게 알려 주세요.", 502)
        if "timeout" in msg.lower() or "deadline" in msg.lower():
            return ProviderError("TIMEOUT", "생성 시간이 너무 오래 걸려 중단했어요. 잠시 후 다시 시도해 주세요.", 504)
        if code == 400 and ("safety" in msg.lower() or "blocked" in msg.lower()):
            return ProviderError("BLOCKED", "요청한 내용으로는 이미지를 만들 수 없어요. 설명을 바꿔 다시 시도해 주세요.", 422)
        return ProviderError("AI_ERROR", "AI가 요청을 처리하지 못했어요. 잠시 후 다시 시도해 주세요.", 502)


def _first_image(response: Any) -> bytes | None:
    for cand in getattr(response, "candidates", None) or []:
        content = getattr(cand, "content", None)
        for part in getattr(content, "parts", None) or []:
            inline = getattr(part, "inline_data", None)
            if inline is not None and getattr(inline, "data", None):
                return inline.data
    return None


def _block_reason(response: Any) -> str | None:
    feedback = getattr(response, "prompt_feedback", None)
    reason = getattr(feedback, "block_reason", None)
    if reason:
        return str(reason)
    for cand in getattr(response, "candidates", None) or []:
        fr = str(getattr(cand, "finish_reason", "") or "")
        if any(k in fr.upper() for k in ("SAFETY", "PROHIBITED", "BLOCK")):
            return fr
    return None


def parse_suggestions(text: str) -> list[str]:
    """모델 응답에서 문장 3개를 뽑는다. JSON 배열이 아니면 줄 단위로 대체한다."""
    text = text.strip()
    items: list[str] = []
    match = re.search(r"\[.*\]", text, re.S)
    if match:
        try:
            parsed = json.loads(match.group(0))
            items = [str(x).strip() for x in parsed if str(x).strip()]
        except json.JSONDecodeError:
            items = []
    if not items:
        items = [re.sub(r"^[\s\-\*\d\.\)\"]+|\"$", "", line).strip() for line in text.splitlines()]
        items = [i for i in items if i]
    items = [i[:200] for i in items][:3]
    if not items:
        raise ProviderError("EMPTY", "추천 문장을 만들지 못했어요. 다시 시도해 주세요.", 502)
    return items
