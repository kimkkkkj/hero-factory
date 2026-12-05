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
            "A rough sketch is attached. Follow its overall shape, pose and composition closely, "
            "but redraw it as a polished finished asset."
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
            "A rough sketch of the character is attached. Use it as the character design "
            "(silhouette, proportions, outfit and details) and draw that same character, polished, in every cell."
            if has_reference
            else "No sketch is attached. Design the character from the description only."
        ),
        "ui_sketch_instruction": (
            "A rough sketch is attached. Use it as a guide for the shapes, frame style and arrangement "
            "of the UI elements, and redraw everything as clean finished game UI."
            if has_reference
            else "No sketch is attached. Design the UI from the theme only."
        ),
    }
    return _template(req.mode.value).format_map(_SafeDict(values))


def build_recommend_prompt(prompt: str, mode: Mode) -> str:
    return _template("recommend").format_map(
        _SafeDict({"prompt": prompt.strip(), "mode_text": styles()["modes"][mode.value]})
    )
