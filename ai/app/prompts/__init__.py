"""모드별 프롬프트 템플릿 로더. 템플릿은 같은 폴더의 .txt/.json 파일이라 코드 수정 없이 다듬을 수 있다."""
from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path

from app.schemas.generate import GenerateRequest, Mode

PROMPT_DIR = Path(__file__).parent


class _SafeDict(dict):
    def __missing__(self, key: str) -> str:  # 템플릿에 모르는 자리표시자가 있어도 깨지지 않게
        return ""


@lru_cache
def _template(name: str) -> str:
    return (PROMPT_DIR / f"{name}.txt").read_text(encoding="utf-8")


@lru_cache
def styles() -> dict:
    return json.loads((PROMPT_DIR / "styles.json").read_text(encoding="utf-8"))


def style_level_text(level: int) -> str:
    if level < 34:
        return "subtle, keep it close to the sketch/description"
    if level < 67:
        return "balanced"
    return "strong, push the style clearly"


# 스케치는 화면 테마에 따라 어두운 바탕 + 밝은 선이거나 그 반대라서, 그 색을 그대로 따라 그리지 않게 한다
SKETCH_NOTE = (
    "The sketch's background color and line color are NOT part of the design; "
    "only its shapes, proportions and placement matter."
)

# UI: 스케치가 있으면 그린 것만 그대로(개수 · 위치 · 크기). 없을 때만 기본 UI 묶음을 깐다
UI_FROM_SKETCH = (
    "Recreate exactly the UI elements drawn in the sketch: the same number of elements, in the same positions, "
    "with the same relative sizes and shapes (a long bar stays a long bar, a round button stays round, "
    "a grid of boxes stays a grid with the same count). Read each drawn shape as the UI element it most likely is "
    "(button, gauge bar, icon slot, panel, dialogue box ...), guided by the theme text. "
    "Do NOT add elements that are not in the sketch and do NOT rearrange them into a different layout."
)
UI_DEFAULT_KIT = """Place these elements neatly on a single sheet with even spacing, like an asset atlas, each separated with clear space:
- 3 buttons (normal, hover, pressed) of the same style
- HP bar and MP bar (empty frame + fill)
- a set of 8 item/skill icons in matching frames
- a 4x2 grid of inventory slots
- a dialogue box frame with a name tag
- a small panel/window frame"""


def build_generate_prompt(req: GenerateRequest, has_reference: bool) -> str:
    s = styles()
    cols, rows = req.grid()
    row_actions = ", ".join(s["sprite_rows"][:rows])
    values = {
        "prompt": req.prompt.strip() or "(no description, follow the sketch)",
        "style_text": s["styles"].get(req.style or "", s["default_style"]),
        "style_level": req.style_level,
        "style_level_text": style_level_text(req.style_level),
        "cols": cols,
        "rows": rows,
        "frames": cols * rows,
        "row_actions": row_actions,
        "action_text": s["actions"].get(req.action(), "walking"),
        "sketch_instruction": (
            "A rough sketch is attached and it is the MAIN reference. Keep exactly what it shows: "
            "the same kind of subject, silhouette, pose, proportions, parts and composition. "
            "Use the description only to fill in details, materials and colors (if it is empty, work out "
            "what the sketch shows). Redraw it as a polished finished asset; do not replace it with a different design."
            + " " + SKETCH_NOTE
            if has_reference
            else "No sketch is attached. Design the subject from the description only."
        ),
        "reference_instruction": (
            "use the attached image as the exact character design (same look, colors and proportions). "
            "If it is a rough sketch, follow its shape and proportions and redraw it as a clean finished character."
            if has_reference
            else "design a character from the extra direction below."
        ),
        "sheet_sketch_instruction": (
            "A rough sketch of the character is attached and it is the MAIN reference. Use it as the character design "
            "(silhouette, proportions, outfit and details) and draw that same character, polished, in every cell."
            + " " + SKETCH_NOTE
            if has_reference
            else "No sketch is attached. Design the character from the description only."
        ),
        "ui_sketch_instruction": (
            "A rough sketch (wireframe) is attached and it is the MAIN reference for the arrangement of the UI elements. "
            "Redraw it as clean finished game UI in the theme above."
            + " " + SKETCH_NOTE
            if has_reference
            else "No sketch is attached. Design the UI from the theme only."
        ),
        "ui_elements": UI_FROM_SKETCH if has_reference else UI_DEFAULT_KIT,
    }
    return _template(req.mode.value).format_map(_SafeDict(values))


def build_recommend_prompt(prompt: str, mode: Mode) -> str:
    return _template("recommend").format_map(
        _SafeDict({"prompt": prompt.strip(), "mode_text": styles()["modes"][mode.value]})
    )
