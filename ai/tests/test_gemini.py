"""GeminiProvider 요청 형식 검증 (실제 네트워크 호출 없음, 가짜 클라이언트 사용)."""
import io
from types import SimpleNamespace

import pytest
from PIL import Image

from app.config import Settings
from app.providers.base import ProviderError
from app.providers.gemini import GeminiProvider, parse_suggestions
from app.schemas.generate import GenerateRequest, Mode


def _png(w=64, h=64) -> bytes:
    buf = io.BytesIO()
    Image.new("RGBA", (w, h), (0, 0, 255, 255)).save(buf, format="PNG")
    return buf.getvalue()


class FakeModels:
    def __init__(self, response=None, error=None):
        self.calls = []
        self.response = response
        self.error = error

    def generate_content(self, **kwargs):
        self.calls.append(kwargs)
        if self.error:
            raise self.error
        return self.response


def _image_response(data: bytes):
    part = SimpleNamespace(inline_data=SimpleNamespace(data=data, mime_type="image/png"), text=None)
    return SimpleNamespace(candidates=[SimpleNamespace(content=SimpleNamespace(parts=[part]), finish_reason="STOP")],
                           prompt_feedback=None)


def _provider(models: FakeModels) -> GeminiProvider:
    settings = Settings(provider="gemini", gemini_api_key="fake", gemini_image_model="img-model-x", gemini_text_model="txt-model-y")
    return GeminiProvider(settings, client=SimpleNamespace(models=models))


def test_object_request_with_sketch_uses_image_model_and_inline_png():
    models = FakeModels(response=_image_response(_png()))
    p = _provider(models)
    req = GenerateRequest(mode=Mode.OBJECT, prompt="칼을 든 기사", style="pixel", style_level=80, seed=1234)
    out = p.generate(req, sketch=_png(32, 32))

    call = models.calls[0]
    assert call["model"] == "img-model-x"
    text, part = call["contents"]
    assert "칼을 든 기사" in text and "sketch is attached" in text and "pixel art" in text
    assert part.inline_data.mime_type == "image/png"
    assert call["config"].response_modalities == ["IMAGE"]
    assert call["config"].image_config.aspect_ratio == "1:1"
    assert call["config"].seed == 1234
    assert out.model == "img-model-x" and out.png.startswith(b"\x89PNG")


def test_object_without_sketch_is_text_only():
    models = FakeModels(response=_image_response(_png()))
    _provider(models).generate(GenerateRequest(mode=Mode.OBJECT, prompt="슬라임"), sketch=None)
    contents = models.calls[0]["contents"]
    assert len(contents) == 1 and "No sketch is attached" in contents[0]


def test_sprite_prompt_contains_grid_and_rows():
    models = FakeModels(response=_image_response(_png()))
    req = GenerateRequest(mode=Mode.SPRITE, prompt="모험가", options={"cols": 4, "rows": 4})
    _provider(models).generate(req, sketch=None)
    text = models.calls[0]["contents"][0]
    assert "4 columns x 4 rows" in text and "walking, running, jumping, attacking" in text


def test_sprite_with_sketch_sends_image_and_uses_it_as_character():
    models = FakeModels(response=_image_response(_png()))
    req = GenerateRequest(mode=Mode.SPRITE, prompt="", options={"cols": 4, "rows": 2})
    _provider(models).generate(req, sketch=_png())
    contents = models.calls[0]["contents"]
    assert len(contents) == 2
    assert "sketch of the character is attached" in contents[0] and "every cell" in contents[0]


def test_ui_with_sketch_sends_image_and_follows_layout():
    models = FakeModels(response=_image_response(_png()))
    _provider(models).generate(GenerateRequest(mode=Mode.UI, prompt="HUD"), sketch=_png())
    contents = models.calls[0]["contents"]
    assert len(contents) == 2 and "arrangement of the UI elements" in contents[0]
    # 스케치가 있으면 그린 것만: 기본 UI 묶음 목록은 넣지 않는다
    assert "Recreate exactly the UI elements drawn in the sketch" in contents[0]
    assert "inventory slots" not in contents[0]


def test_sprite_and_ui_without_sketch_say_so():
    models = FakeModels(response=_image_response(_png()))
    _provider(models).generate(GenerateRequest(mode=Mode.SPRITE, prompt="모험가"), sketch=None)
    _provider(models).generate(GenerateRequest(mode=Mode.UI, prompt="HUD"), sketch=None)
    assert "No sketch is attached" in models.calls[0]["contents"][0]
    assert "No sketch is attached" in models.calls[1]["contents"][0]


def test_animation_prompt_uses_reference_and_action():
    models = FakeModels(response=_image_response(_png()))
    req = GenerateRequest(mode=Mode.ANIMATION, prompt="가볍게", options={"action": "attack", "frames": 8})
    _provider(models).generate(req, sketch=_png())
    call = models.calls[0]
    assert "melee attack" in call["contents"][0] and "8 frames" in call["contents"][0]
    assert "attached image as the exact character" in call["contents"][0]
    assert call["config"].image_config.aspect_ratio == "16:9"


def test_ui_aspect_ratio():
    models = FakeModels(response=_image_response(_png()))
    _provider(models).generate(GenerateRequest(mode=Mode.UI, prompt="HUD"), sketch=None)
    assert models.calls[0]["config"].image_config.aspect_ratio == "4:3"


def test_blocked_response_gives_korean_message():
    blocked = SimpleNamespace(candidates=[], prompt_feedback=SimpleNamespace(block_reason="SAFETY"))
    with pytest.raises(ProviderError) as e:
        _provider(FakeModels(response=blocked)).generate(GenerateRequest(mode=Mode.OBJECT, prompt="x"), None)
    assert e.value.code == "BLOCKED" and "만들 수 없어요" in e.value.message


def test_quota_error_translated():
    err = Exception("429 RESOURCE_EXHAUSTED")
    with pytest.raises(ProviderError) as e:
        _provider(FakeModels(error=err)).generate(GenerateRequest(mode=Mode.OBJECT, prompt="x"), None)
    assert e.value.status == 429


def test_recommend_uses_text_model_and_parses_json():
    resp = SimpleNamespace(text='["문장 하나", "문장 둘", "문장 셋", "넷"]')
    models = FakeModels(response=resp)
    out = _provider(models).recommend("기사", Mode.OBJECT)
    assert out == ["문장 하나", "문장 둘", "문장 셋"]
    call = models.calls[0]
    assert call["model"] == "txt-model-y"
    assert "기사" in call["contents"] and "JSON" in call["contents"]
    assert call["config"].response_mime_type == "application/json"


def test_parse_suggestions_fallback_lines():
    assert parse_suggestions("1. 첫째\n2. 둘째\n3. 셋째") == ["첫째", "둘째", "셋째"]


def test_gemini_without_key_falls_back_to_mock(monkeypatch):
    import app.providers as providers

    monkeypatch.setenv("AI_PROVIDER", "gemini")
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    providers.get_provider.cache_clear()
    try:
        assert providers.get_provider().name == "mock"
        assert "fallback_reason" in providers.provider_status()
    finally:
        monkeypatch.setenv("AI_PROVIDER", "mock")
        providers._fallback_reason = None
        providers.get_provider.cache_clear()


def test_ui_without_sketch_uses_default_kit():
    models = FakeModels(response=_image_response(_png()))
    _provider(models).generate(GenerateRequest(mode=Mode.UI, prompt="HUD"), sketch=None)
    assert "inventory slots" in models.calls[0]["contents"][0]


def test_ui_aspect_follows_wide_sketch():
    models = FakeModels(response=_image_response(_png()))
    _provider(models).generate(GenerateRequest(mode=Mode.UI, prompt="HUD"), sketch=_png(320, 100))
    assert models.calls[0]["config"].image_config.aspect_ratio == "21:9"
    _provider(models).generate(GenerateRequest(mode=Mode.UI, prompt="panel"), sketch=_png(100, 150))
    assert models.calls[1]["config"].image_config.aspect_ratio == "2:3"
