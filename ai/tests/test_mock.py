import base64
import io

from PIL import Image, ImageDraw

from tests.conftest import KEY


def _decode(res):
    body = res.json()
    img = Image.open(io.BytesIO(base64.b64decode(body["image_base64"])))
    return body, img


def _sketch_b64() -> str:
    img = Image.new("RGBA", (300, 300), (255, 255, 255, 0))
    d = ImageDraw.Draw(img)
    d.ellipse([60, 40, 240, 220], outline=(0, 0, 0, 255), width=8)
    d.line([150, 220, 150, 290], fill=(0, 0, 0, 255), width=8)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return base64.b64encode(buf.getvalue()).decode()


def test_health_reports_provider(client):
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["provider"] == "mock"


def test_internal_key_required(client):
    assert client.post("/generate", json={"mode": "object", "prompt": "기사"}).status_code == 401
    assert client.post("/generate", json={"mode": "object", "prompt": "기사"}, headers={"X-Internal-Key": "nope"}).status_code == 401
    assert client.post("/recommend", json={"prompt": "기사"}).status_code == 401


def test_object_with_sketch_returns_png(client):
    res = client.post("/generate", headers=KEY, json={
        "mode": "object", "prompt": "칼을 들고 있는 사람의 모습, 흰색 바탕", "style": "cartoon",
        "style_level": 60, "seed": 42, "sketch_base64": _sketch_b64()})
    assert res.status_code == 200, res.text
    body, img = _decode(res)
    assert body["provider"] == "mock"
    assert img.format == "PNG" and img.size == (768, 768)


def test_object_without_sketch_is_deterministic_by_seed(client):
    payload = {"mode": "object", "prompt": "슬라임", "seed": 7}
    a = client.post("/generate", headers=KEY, json=payload).json()["image_base64"]
    b = client.post("/generate", headers=KEY, json=payload).json()["image_base64"]
    c = client.post("/generate", headers=KEY, json={**payload, "seed": 8}).json()["image_base64"]
    assert a == b and a != c


def test_sprite_sheet_matches_grid(client):
    res = client.post("/generate", headers=KEY, json={
        "mode": "sprite", "prompt": "모험가", "options": {"cols": 4, "rows": 3}, "style": "pixel", "style_level": 80})
    _, img = _decode(res)
    assert img.size == (4 * 192, 3 * 192)
    assert img.mode == "RGBA"  # 투명 배경


def test_animation_frames_grid_and_reference(client):
    res = client.post("/generate", headers=KEY, json={
        "mode": "animation", "prompt": "점프", "options": {"action": "jump", "frames": 8},
        "sketch_base64": _sketch_b64()})
    _, img = _decode(res)
    assert img.size == (4 * 192, 2 * 192)
    # 프레임마다 내용이 달라야 재생했을 때 움직인다
    f0 = img.crop((0, 0, 192, 192)).tobytes()
    f3 = img.crop((3 * 192, 0, 4 * 192, 192)).tobytes()
    assert f0 != f3


def test_ui_sheet(client):
    _, img = _decode(client.post("/generate", headers=KEY, json={"mode": "ui", "prompt": "판타지 RPG UI", "style": "dark_fantasy"}))
    assert img.size == (1024, 768)


def test_all_styles(client):
    for style in ["pixel", "cartoon", "dark_fantasy", "chibi", "watercolor", "cel_shading"]:
        res = client.post("/generate", headers=KEY, json={"mode": "object", "prompt": "기사", "style": style, "style_level": 100})
        assert res.status_code == 200, style


def test_invalid_inputs(client):
    assert client.post("/generate", headers=KEY, json={"mode": "video"}).status_code == 422
    assert client.post("/generate", headers=KEY, json={"mode": "object", "style": "famous-game"}).status_code == 422
    res = client.post("/generate", headers=KEY, json={"mode": "object", "sketch_base64": "!!!notbase64"})
    assert res.status_code == 400
    assert res.json()["detail"]["message"] == "스케치 이미지 형식이 올바르지 않아요."


def test_recommend_mock_returns_three(client):
    res = client.post("/recommend", headers=KEY, json={"prompt": "칼을 든 기사", "mode": "object"})
    assert res.status_code == 200
    s = res.json()["suggestions"]
    assert len(s) == 3 and all(x.startswith("칼을 든 기사") for x in s)
    empty = client.post("/recommend", headers=KEY, json={"prompt": "", "mode": "ui"}).json()["suggestions"]
    assert len(empty) == 3
