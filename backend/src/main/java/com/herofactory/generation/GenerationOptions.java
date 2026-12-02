package com.herofactory.generation;

import com.herofactory.common.exception.ApiException;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;

/** 모드별 옵션을 검증하고 기본값을 채운다. 결과는 DB(options JSON)와 ai 서버 요청에 그대로 쓰인다. */
public final class GenerationOptions {

    public static final Set<String> STYLES = Set.of("pixel", "cartoon", "dark_fantasy", "chibi", "watercolor", "cel_shading");
    public static final Set<String> ACTIONS = Set.of("walk", "run", "attack", "jump", "idle");

    private GenerationOptions() {}

    public static Map<String, Object> build(Generation.Mode mode, Integer cols, Integer rows, String action, Integer frames) {
        Map<String, Object> o = new LinkedHashMap<>();
        switch (mode) {
            case SPRITE -> {
                int c = clamp(cols, 2, 6, 4);
                int r = clamp(rows, 1, 6, 4);
                o.put("cols", c);
                o.put("rows", r);
            }
            case ANIMATION -> {
                String a = action == null || action.isBlank() ? "walk" : action;
                if (!ACTIONS.contains(a)) throw ApiException.badRequest("동작은 걷기·달리기·공격·점프·대기 중에서 골라 주세요.");
                int f = clamp(frames, 4, 8, 8);
                if (f % 4 != 0) f = 8;
                o.put("action", a);
                o.put("frames", f);
                o.put("cols", 4);
                o.put("rows", f / 4);
            }
            case UI -> o.put("layout", "sheet");
            case OBJECT -> { }
        }
        return o;
    }

    public static String normalizeStyle(String style) {
        if (style == null || style.isBlank() || "none".equals(style)) return null;
        if (!STYLES.contains(style)) throw ApiException.badRequest("지원하지 않는 스타일입니다.");
        return style;
    }

    private static int clamp(Integer v, int min, int max, int def) {
        if (v == null) return def;
        return Math.max(min, Math.min(max, v));
    }
}
