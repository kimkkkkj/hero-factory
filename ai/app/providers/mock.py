"""네트워크 없이 Pillow로 결과를 그리는 기본 provider.

- object: 스케치가 있으면 선을 따라 색을 입히고, 없으면 시드로 픽셀 캐릭터를 만든다. 결과 그림만 두고 구석에 MOCK 표시만 넣는다.
- sprite / animation: 요청한 격자(cols x rows)에 정확히 맞춘 시트. 칸마다 포즈를 조금씩 바꿔 실제로 재생된다.
- ui: 버튼·게이지·아이콘·슬롯·대화창을 한 장에 배치한 시트.
"""
from __future__ import annotations

import io
import math
import random
import zlib
from functools import lru_cache
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont, ImageOps

from app.config import get_settings
from app.providers.base import GeneratedImage, ImageProvider, ProviderError
from app.schemas.generate import GenerateRequest, Mode

PALETTES: dict[str, list[tuple[int, int, int]]] = {
    "default": [(31, 43, 255), (123, 140, 255), (255, 210, 63), (11, 13, 46)],
    "pixel": [(58, 134, 255), (131, 56, 236), (255, 190, 11), (13, 19, 33)],
    "cartoon": [(255, 107, 107), (255, 230, 109), (78, 205, 196), (41, 47, 54)],
    "dark_fantasy": [(110, 40, 60), (70, 70, 90), (200, 160, 90), (12, 10, 16)],
    "chibi": [(255, 160, 200), (255, 230, 240), (130, 200, 255), (60, 40, 70)],
    "watercolor": [(110, 170, 200), (200, 225, 210), (240, 180, 140), (60, 70, 80)],
    "cel_shading": [(46, 196, 182), (203, 243, 240), (255, 159, 28), (14, 42, 42)],
}

FONT_CANDIDATES = [
    "/usr/share/fonts/truetype/nanum/NanumGothicBold.ttf",
    "/usr/share/fonts/truetype/nanum/NanumGothic.ttf",
    "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc",
    "C:/Windows/Fonts/malgunbd.ttf",
    "C:/Windows/Fonts/malgun.ttf",
    "/System/Library/Fonts/AppleSDGothicNeo.ttc",
]


@lru_cache(maxsize=8)
def _font(size: int) -> tuple[ImageFont.ImageFont, bool]:
    """(폰트, 한글 지원 여부)."""
    candidates = [get_settings().mock_font_path] + FONT_CANDIDATES
    for path in candidates:
        if path and Path(path).exists():
            try:
                return ImageFont.truetype(path, size), True
            except OSError:
                continue
    return ImageFont.load_default(size=size), False


def _text(draw: ImageDraw.ImageDraw, xy, text: str, size: int, fill, anchor: str = "la") -> None:
    font, korean = _font(size)
    if not korean:
        text = text.encode("ascii", "ignore").decode() or "(prompt)"
    draw.text(xy, text, font=font, fill=fill, anchor=anchor)


def _rng(req: GenerateRequest) -> random.Random:
    return random.Random(req.seed * 1_000_003 + zlib.crc32(req.prompt.encode("utf-8")) + zlib.crc32(req.mode.value.encode()))


def _palette(req: GenerateRequest, rnd: random.Random) -> list[tuple[int, int, int]]:
    base = PALETTES.get(req.style or "default", PALETTES["default"])
    shift = rnd.randint(-25, 25)
    return [tuple(max(0, min(255, c + shift)) for c in col) for col in base]  # type: ignore[misc]


def _sprite_mask(rnd: random.Random, n: int = 12) -> list[list[int]]:
    """좌우 대칭 픽셀 캐릭터. 0=빈칸, 1=몸, 2=밝은 면, 3=포인트."""
    grid = [[0] * n for _ in range(n)]
    half = n // 2
    for y in range(1, n - 1):
        for x in range(1, half):
            dist = abs(y - n / 2) / n + (half - x) / n
            if rnd.random() > dist * 1.1:
                v = 2 if y < n // 3 else (3 if rnd.random() < 0.15 else 1)
                grid[y][x] = grid[y][n - 1 - x] = v
        if 1 < y < n - 2:
            grid[y][half - 1] = grid[y][half] = grid[y][half - 1] or 1
    return grid


def _draw_sprite(img: Image.Image, mask, palette, box: tuple[int, int, int, int], pose: dict | None = None) -> None:
    """mask를 box 안에 그린다. pose: dy(위아래), squash(가로 늘림), tilt(기울기), arm(공격 이펙트)."""
    pose = pose or {}
    n = len(mask)
    x0, y0, x1, y1 = box
    cell = max(1, int(min(x1 - x0, y1 - y0) / (n + 4)))
    layer = Image.new("RGBA", (cell * (n + 2), cell * (n + 2)), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    colors = {1: palette[0], 2: palette[1], 3: palette[2]}
    for y in range(n):
        for x in range(n):
            v = mask[y][x]
            if v:
                d.rectangle([(x + 1) * cell, (y + 1) * cell, (x + 2) * cell - 1, (y + 2) * cell - 1], fill=colors[v] + (255,))
    # 외곽선
    alpha = layer.getchannel("A")
    outline = alpha.filter(ImageFilter.MaxFilter(3 if cell < 6 else 5))
    edge = ImageChops.subtract(outline, alpha)
    dark = Image.new("RGBA", layer.size, (10, 10, 20, 255))
    layer = Image.composite(dark, layer, edge)
    # 눈
    d = ImageDraw.Draw(layer)
    ey = (n // 3 + 1) * cell
    for ex in (n // 2 - 1, n // 2 + 2):
        d.rectangle([ex * cell, ey, ex * cell + cell - 1, ey + cell - 1], fill=(255, 255, 255, 255))

    sx = pose.get("squash", 1.0)
    if sx != 1.0:
        layer = layer.resize((int(layer.width * sx), int(layer.height / sx)), Image.NEAREST)
    tilt = pose.get("tilt", 0)
    if tilt:
        layer = layer.rotate(tilt, resample=Image.NEAREST, expand=True)
    cx = (x0 + x1) // 2 + int(pose.get("dx", 0) * cell)
    base_y = y1 - cell
    top = base_y - layer.height + int(pose.get("dy", 0) * cell)
    # 그림자
    sd = ImageDraw.Draw(img, "RGBA")
    shadow_w = int(layer.width * (0.7 - min(0.3, abs(pose.get("dy", 0)) * 0.05)))
    sd.ellipse([cx - shadow_w // 2, base_y - cell // 2, cx + shadow_w // 2, base_y + cell // 2], fill=(0, 0, 0, 70))
    img.alpha_composite(layer, (cx - layer.width // 2, top))
    if pose.get("arm"):
        ad = ImageDraw.Draw(img, "RGBA")
        r = int(cell * (n / 2 + 2))
        ad.arc([cx - r, top + cell, cx + r, top + cell + 2 * r], start=-70, end=pose["arm"], fill=palette[2] + (230,), width=max(2, cell))


def _apply_style(img: Image.Image, req: GenerateRequest) -> Image.Image:
    level = req.style_level / 100
    if req.style == "pixel" and level > 0:
        factor = max(2, int(2 + level * 10))
        small = img.resize((max(1, img.width // factor), max(1, img.height // factor)), Image.NEAREST)
        return small.resize(img.size, Image.NEAREST)
    if req.style == "watercolor":
        return img.filter(ImageFilter.GaussianBlur(0.5 + level * 2.5))
    if req.style == "cel_shading":
        rgb = ImageOps.posterize(img.convert("RGB"), max(2, 6 - int(level * 4)))
        if img.mode != "RGBA":
            return rgb
        out = rgb.convert("RGBA")
        out.putalpha(img.getchannel("A"))
        return out
    return img


def _png(img: Image.Image) -> bytes:
    buf = io.BytesIO()
    img.save(buf, format="PNG", optimize=True)
    return buf.getvalue()


def _sketch_bg(rgb: Image.Image) -> tuple[int, int, int]:
    """스케치 바탕색 = 네 귀퉁이 평균(라이트는 흰 바탕 · 다크는 까만 바탕으로 저장된다)."""
    w, h = rgb.size
    corners = [rgb.getpixel(p) for p in ((0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1))]
    return tuple(sum(c[k] for c in corners) // 4 for k in range(3))  # type: ignore[return-value]


def _sketch_cutout(src: Image.Image) -> Image.Image:
    """스케치에서 바탕을 빼고 선만 남긴 RGBA(시트에 붙일 때 네모 바탕이 보이지 않게)."""
    rgb = Image.alpha_composite(Image.new("RGBA", src.size, (255, 255, 255, 255)), src.convert("RGBA")).convert("RGB")
    diff = ImageChops.difference(rgb, Image.new("RGB", rgb.size, _sketch_bg(rgb))).convert("L")
    # 무채색 선(기본 잉크: 다크면 흰 선)은 어두운 잉크로 바꿔 어떤 바탕에서도 보이게 한다. 색을 고른 선은 그대로
    hsv_s = rgb.convert("HSV").getchannel("S")
    ink = Image.new("RGB", rgb.size, (24, 24, 32))
    rgb = Image.composite(rgb, ink, hsv_s.point(lambda v: 255 if v > 60 else 0))
    out = rgb.convert("RGBA")
    out.putalpha(diff.point(lambda v: 0 if v < 12 else min(255, v * 3)))
    bbox = out.getchannel("A").getbbox()
    return out.crop(bbox) if bbox else out


def _mock_badge(draw: ImageDraw.ImageDraw, x: int, y: int, scale: float = 1.0) -> None:
    w, h = int(78 * scale), int(28 * scale)
    draw.rounded_rectangle([x, y, x + w, y + h], radius=h // 2, fill=(31, 43, 255, 235))
    _text(draw, (x + w // 2, y + h // 2), "MOCK", max(10, int(15 * scale)), (255, 255, 255, 255), anchor="mm")


class MockProvider(ImageProvider):
    name = "mock"

    def generate(self, req: GenerateRequest, sketch: bytes | None) -> GeneratedImage:
        if req.mode == Mode.OBJECT:
            img = self._object(req, sketch)
        elif req.mode in (Mode.SPRITE, Mode.ANIMATION):
            img = self._sheet(req, sketch=sketch)
        else:
            img = self._ui(req)
        return GeneratedImage(png=_png(img), width=img.width, height=img.height, model="pillow")

    # ---------- object ----------
    def _object(self, req: GenerateRequest, sketch: bytes | None) -> Image.Image:
        rnd = _rng(req)
        pal = _palette(req, rnd)
        size = 768
        bg_top = tuple(min(255, c + 200) for c in pal[3])
        img = Image.new("RGBA", (size, size), bg_top + (255,))
        grad = Image.linear_gradient("L").resize((size, size))
        tint = Image.new("RGBA", (size, size), pal[1] + (255,))
        img = Image.composite(tint, img, grad.point(lambda v: int(v * 0.35)))

        if sketch:
            img = self._colorize_sketch(img, sketch, pal, rnd)
        else:
            _draw_sprite(img, _sprite_mask(rnd), pal, (size // 6, size // 8, size * 5 // 6, size * 7 // 8))
        img = _apply_style(img, req).convert("RGB")

        # 프롬프트 · 시드 글자는 그림에 넣지 않는다(화면에 따로 보인다). 목업이라는 표시만 구석에 작게
        d = ImageDraw.Draw(img, "RGBA")
        _mock_badge(d, size - 102, 20)
        return img

    def _colorize_sketch(self, img: Image.Image, sketch: bytes, pal, rnd: random.Random) -> Image.Image:
        try:
            src = Image.open(io.BytesIO(sketch))
            src.load()
        except Exception as exc:  # noqa: BLE001
            raise ProviderError("BAD_SKETCH", "스케치 이미지를 읽을 수 없어요.", status=400) from exc
        src = ImageOps.exif_transpose(src).convert("RGBA")
        rgb = Image.alpha_composite(Image.new("RGBA", src.size, (255, 255, 255, 255)), src).convert("RGB")
        rgb = ImageOps.contain(rgb, (img.width - 120, img.height - 120))
        # 바탕 = 네 귀퉁이 색(라이트는 흰 바탕 · 다크는 까만 바탕으로 저장된다). 바탕과 다른 곳 = 그린 선
        diff = ImageChops.difference(rgb, Image.new("RGB", rgb.size, _sketch_bg(rgb))).convert("L")
        flat = diff
        strokes = diff.point(lambda v: 255 if v > 40 else 0)
        thick = strokes.filter(ImageFilter.MaxFilter(7))
        # 선으로 둘러싸인 안쪽 영역 = 바깥에서 채우기가 닿지 않는 곳
        outside = Image.new("L", (flat.width + 2, flat.height + 2), 0)
        outside.paste(thick, (1, 1))
        ImageDraw.floodfill(outside, (0, 0), 128)
        interior = outside.crop((1, 1, flat.width + 1, flat.height + 1)).point(lambda v: 255 if v == 0 else 0)
        ox = (img.width - flat.width) // 2
        oy = (img.height - flat.height) // 2
        grad = Image.linear_gradient("L").resize(flat.size)
        fill = Image.composite(Image.new("RGBA", flat.size, pal[1] + (255,)), Image.new("RGBA", flat.size, pal[2] + (255,)), grad)
        body = Image.composite(Image.new("RGBA", flat.size, pal[0] + (255,)), Image.new("RGBA", flat.size, pal[2] + (255,)), grad)
        glow = strokes.filter(ImageFilter.MaxFilter(15)).filter(ImageFilter.GaussianBlur(8))
        img.paste(Image.new("RGBA", flat.size, pal[1] + (255,)), (ox, oy), glow.point(lambda v: int(v * 0.6)))
        img.paste(fill, (ox, oy), interior)
        img.paste(body, (ox, oy), thick)
        img.paste(Image.new("RGBA", flat.size, (12, 12, 24, 255)), (ox, oy), strokes.filter(ImageFilter.MinFilter(3)))
        # 반짝이
        d = ImageDraw.Draw(img, "RGBA")
        for _ in range(14):
            x, y = rnd.randint(ox, ox + flat.width), rnd.randint(oy, oy + flat.height)
            r = rnd.randint(2, 5)
            d.ellipse([x - r, y - r, x + r, y + r], fill=(255, 255, 255, 180))
        return img

    # ---------- sprite / animation ----------
    def _sheet(self, req: GenerateRequest, sketch: bytes | None) -> Image.Image:
        rnd = _rng(req)
        pal = _palette(req, rnd)
        cols, rows = req.grid()
        cell = 192
        sheet = Image.new("RGBA", (cols * cell, rows * cell), (0, 0, 0, 0))
        mask = _sprite_mask(rnd)
        ref = None
        if sketch:
            try:
                ref = _sketch_cutout(Image.open(io.BytesIO(sketch)))
                ref = ImageOps.contain(ref, (int(cell * 0.7), int(cell * 0.7)))
            except Exception:  # noqa: BLE001
                ref = None
        frames = cols * rows
        for i in range(frames):
            r, c = divmod(i, cols)
            if req.mode == Mode.SPRITE:
                action = ["walk", "run", "jump", "attack", "idle", "idle"][min(r, 5)]
                t = c / cols
            else:
                action = req.action()
                t = i / frames
            pose = self._pose(action, t)
            box = (c * cell, r * cell, (c + 1) * cell, (r + 1) * cell)
            if ref is not None:
                self._draw_ref(sheet, ref, box, pose)
            else:
                _draw_sprite(sheet, mask, pal, (box[0] + 16, box[1] + 16, box[2] - 16, box[3] - 8), pose)
            d = ImageDraw.Draw(sheet, "RGBA")
            _text(d, (box[0] + 8, box[1] + 6), "MOCK", 12, (31, 43, 255, 200))
        return _apply_style(sheet, req)

    @staticmethod
    def _pose(action: str, t: float) -> dict:
        wave = math.sin(t * 2 * math.pi)
        if action == "walk":
            return {"dy": -abs(wave) * 0.8, "dx": 0, "tilt": wave * 4}
        if action == "run":
            return {"dy": -abs(wave) * 1.6, "tilt": -8 + wave * 4, "squash": 1.0 + 0.06 * abs(wave)}
        if action == "jump":
            h = math.sin(t * math.pi)
            squash = 1.15 if t < 0.15 or t > 0.85 else 0.92
            return {"dy": -h * 5, "squash": squash}
        if action == "attack":
            return {"dx": wave * 0.6, "tilt": -12 * max(0.0, wave), "arm": int(-70 + 160 * t) if 0.25 < t < 0.75 else 0}
        return {"dy": -0.4 * (1 + wave) / 2, "squash": 1.0 + 0.04 * wave}  # idle

    @staticmethod
    def _draw_ref(sheet: Image.Image, ref: Image.Image, box, pose: dict) -> None:
        layer = ref
        sx = pose.get("squash", 1.0)
        if sx != 1.0:
            layer = layer.resize((max(1, int(layer.width * sx)), max(1, int(layer.height / sx))))
        if pose.get("tilt"):
            layer = layer.rotate(pose["tilt"], expand=True, resample=Image.BICUBIC)
        cx = (box[0] + box[2]) // 2 + int(pose.get("dx", 0) * 8)
        base = box[3] - 12
        top = base - layer.height + int(pose.get("dy", 0) * 8)
        d = ImageDraw.Draw(sheet, "RGBA")
        d.ellipse([cx - 40, base - 6, cx + 40, base + 6], fill=(0, 0, 0, 60))
        sheet.alpha_composite(layer, (cx - layer.width // 2, max(box[1], top)))

    # ---------- ui ----------
    def _ui(self, req: GenerateRequest) -> Image.Image:
        rnd = _rng(req)
        pal = _palette(req, rnd)
        w, h = 1024, 768
        img = Image.new("RGB", (w, h), pal[3])
        d = ImageDraw.Draw(img, "RGBA")
        radius = 6 if req.style == "pixel" else 18
        # 버튼 3종
        for i, (label, k) in enumerate([("normal", 1.0), ("hover", 1.2), ("pressed", 0.75)]):
            col = tuple(min(255, int(c * k)) for c in pal[0])
            x = 40 + i * 200
            d.rounded_rectangle([x, 40, x + 170, 100], radius=radius, fill=col + (255,), outline=pal[1] + (255,), width=3)
            _text(d, (x + 85, 70), label, 18, (255, 255, 255, 255), anchor="mm")
        # 게이지
        for i, (col, ratio) in enumerate([((230, 57, 70), 0.75), ((58, 134, 255), 0.5), ((255, 190, 11), 0.3)]):
            y = 140 + i * 50
            d.rounded_rectangle([40, y, 600, y + 28], radius=14, fill=(255, 255, 255, 40), outline=pal[1] + (255,), width=2)
            d.rounded_rectangle([44, y + 4, 44 + int(552 * ratio), y + 24], radius=10, fill=col + (255,))
        # 아이콘 8개
        for i in range(8):
            x = 40 + i * 70
            d.rounded_rectangle([x, 310, x + 56, 366], radius=radius // 2, fill=(255, 255, 255, 30), outline=pal[2] + (255,), width=2)
            shape = i % 4
            c = pal[i % 3] + (255,)
            if shape == 0:
                d.ellipse([x + 14, 324, x + 42, 352], fill=c)
            elif shape == 1:
                d.polygon([(x + 28, 320), (x + 44, 356), (x + 12, 356)], fill=c)
            elif shape == 2:
                d.rectangle([x + 16, 324, x + 40, 352], fill=c)
            else:
                d.polygon([(x + 28, 318), (x + 46, 338), (x + 28, 358), (x + 10, 338)], fill=c)
        # 인벤토리 4x2
        for r in range(2):
            for c in range(4):
                x, y = 660 + c * 82, 40 + r * 82
                d.rounded_rectangle([x, y, x + 70, y + 70], radius=radius // 2, fill=(255, 255, 255, 25), outline=pal[1] + (255,), width=2)
        # 패널
        d.rounded_rectangle([660, 220, 980, 400], radius=radius, fill=(0, 0, 0, 120), outline=pal[2] + (255,), width=3)
        d.rounded_rectangle([690, 340, 800, 380], radius=radius, fill=pal[0] + (255,))
        d.rounded_rectangle([840, 340, 950, 380], radius=radius, fill=(90, 90, 110, 255))
        # 대화창
        d.rounded_rectangle([40, 440, 980, 640], radius=radius, fill=(0, 0, 0, 160), outline=pal[1] + (255,), width=3)
        d.rounded_rectangle([60, 420, 240, 466], radius=radius, fill=pal[0] + (255,))
        _text(d, (150, 443), "NPC", 20, (255, 255, 255, 255), anchor="mm")
        prompt = req.prompt.strip() or "UI 키트"
        _text(d, (80, 500), prompt[:40], 26, (255, 255, 255, 255))
        _text(d, (80, 560), "▼ 대화창 예시 · seed %d" % req.seed, 18, (200, 200, 220, 255))
        _mock_badge(d, w - 110, h - 52)
        return _apply_style(img, req)

    # ---------- recommend ----------
    def recommend(self, prompt: str, mode: Mode) -> list[str]:
        p = prompt.strip()
        examples = {
            Mode.OBJECT: "칼을 들고 있는 기사",
            Mode.SPRITE: "빨간 망토를 두른 모험가",
            Mode.UI: "판타지 RPG 게임 UI",
            Mode.ANIMATION: "통통 튀는 초록 슬라임",
        }
        base = p or examples[mode]
        tails = {
            Mode.OBJECT: [
                "정면 전신, 굵은 외곽선, 흰색 단색 배경, 게임 캐릭터 일러스트",
                "3/4 시점, 부드러운 명암, 밝은 색감, 투명 배경의 게임 에셋",
                "역동적인 자세, 선명한 실루엣, 판타지 분위기, 단색 배경",
            ],
            Mode.SPRITE: [
                "4x4 스프라이트 시트, 걷기·달리기·점프·공격 동작, 측면 시점, 단색 배경",
                "픽셀 아트 스프라이트 시트, 같은 크기·같은 기준선, 투명 배경",
                "카툰 스타일 스프라이트 시트, 동작별 한 줄씩, 프레임 간격 일정",
            ],
            Mode.UI: [
                "버튼 3종·HP/MP 바·아이콘 8개·인벤토리 슬롯을 한 장에 정리한 UI 키트",
                "금속 테두리와 보석 장식, 어두운 배경, 요소 간 여백이 넉넉한 UI 시트",
                "둥근 모서리의 귀여운 캐주얼 UI, 파스텔 색감, 대화창과 패널 포함",
            ],
            Mode.ANIMATION: [
                "8프레임 걷기 루프, 측면 시점, 같은 크기와 기준선, 단색 배경",
                "부드럽게 이어지는 대기 동작 4프레임, 숨쉬기 표현, 투명 배경",
                "힘찬 공격 모션 8프레임, 잔상 이펙트, 프레임마다 위치 고정",
            ],
        }[mode]
        return [f"{base}, {t}" for t in tails]
