package com.herofactory.ai;

import java.util.List;
import java.util.Map;

/**
 * ai 서버(FastAPI) 호출 추상화. backend는 이미지를 직접 만들지 않고 이 인터페이스로만 요청한다.
 * 테스트에서는 가짜 구현으로 바꿔 끼운다.
 */
public interface AiClient {

    record GenerateRequest(
            String mode,          // object | sprite | ui | animation
            String prompt,
            String style,
            int styleLevel,
            long seed,
            byte[] sketchPng,     // 없으면 null
            Map<String, Object> options
    ) {}

    record GenerateResult(byte[] png, String provider, String model) {}

    record Recommendation(List<String> suggestions, String provider) {}

    GenerateResult generate(GenerateRequest request);

    Recommendation recommend(String prompt, String mode);

    Map<String, Object> health();
}
