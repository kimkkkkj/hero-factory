package com.herofactory.ai;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.herofactory.common.config.AppProperties;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import java.net.http.HttpClient;
import java.net.http.HttpTimeoutException;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Base64;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/** ai 서버에 HTTP(JSON)로 요청한다. 내부 키(X-Internal-Key) 헤더를 항상 붙인다. */
@Slf4j
@Component
public class HttpAiClient implements AiClient {

    static final String KEY_HEADER = "X-Internal-Key";

    private final RestClient client;
    private final ObjectMapper objectMapper;

    public HttpAiClient(AppProperties props, ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
        HttpClient http = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(5))
                .version(HttpClient.Version.HTTP_1_1)
                .build();
        JdkClientHttpRequestFactory factory = new JdkClientHttpRequestFactory(http);
        factory.setReadTimeout(Duration.ofSeconds(props.ai().timeoutSeconds()));
        this.client = RestClient.builder()
                .baseUrl(props.ai().url())
                .requestFactory(factory)
                .defaultHeader(KEY_HEADER, props.ai().internalKey())
                .build();
    }

    @Override
    public GenerateResult generate(GenerateRequest req) {
        Map<String, Object> body = new HashMap<>();
        body.put("mode", req.mode());
        body.put("prompt", req.prompt());
        body.put("style", req.style());
        body.put("style_level", req.styleLevel());
        body.put("seed", req.seed());
        body.put("options", req.options() == null ? Map.of() : req.options());
        if (req.sketchPng() != null) {
            body.put("sketch_base64", Base64.getEncoder().encodeToString(req.sketchPng()));
        }
        JsonNode res = call("/generate", body);
        String b64 = res.path("image_base64").asText(null);
        if (b64 == null || b64.isBlank()) {
            throw new AiClientException("AI_EMPTY", "AI가 이미지를 돌려주지 않았어요. 설명을 조금 바꿔 다시 시도해 주세요.");
        }
        return new GenerateResult(Base64.getDecoder().decode(b64),
                res.path("provider").asText("unknown"), res.path("model").asText(null));
    }

    @Override
    public Recommendation recommend(String prompt, String mode) {
        JsonNode res = call("/recommend", Map.of("prompt", prompt == null ? "" : prompt, "mode", mode));
        List<String> list = new ArrayList<>();
        res.path("suggestions").forEach(n -> list.add(n.asText()));
        return new Recommendation(list, res.path("provider").asText("unknown"));
    }

    @Override
    public Map<String, Object> health() {
        try {
            String raw = client.get().uri("/health").retrieve().body(String.class);
            @SuppressWarnings("unchecked")
            Map<String, Object> map = objectMapper.readValue(raw, Map.class);
            return map;
        } catch (Exception e) {
            return Map.of("status", "down", "message", "AI 서버에 연결할 수 없습니다.");
        }
    }

    private JsonNode call(String path, Object body) {
        try {
            String raw = client.post().uri(path)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .body(String.class);
            return objectMapper.readTree(raw);
        } catch (RestClientResponseException e) {
            String message = "AI 서버가 요청을 처리하지 못했어요. 잠시 후 다시 시도해 주세요.";
            String code = "AI_ERROR";
            try {
                JsonNode detail = objectMapper.readTree(e.getResponseBodyAsString()).path("detail");
                if (detail.hasNonNull("message")) message = detail.get("message").asText();
                if (detail.hasNonNull("code")) code = detail.get("code").asText();
            } catch (Exception ignore) {
                // 본문이 JSON이 아니면 기본 문구 사용
            }
            log.warn("AI server {} returned {}: {}", path, e.getStatusCode(), code);
            throw new AiClientException(code, message, e);
        } catch (ResourceAccessException e) {
            if (hasCause(e, HttpTimeoutException.class)) {
                throw new AiClientException("AI_TIMEOUT", "생성 시간이 너무 오래 걸려 중단했어요. 잠시 후 다시 시도해 주세요.", e);
            }
            throw new AiClientException("AI_UNAVAILABLE", "지금은 AI 서버에 연결할 수 없어 이미지를 만들지 못했어요. 잠시 후 다시 시도해 주세요.", e);
        } catch (AiClientException e) {
            throw e;
        } catch (Exception e) {
            log.warn("AI server {} call failed", path, e);
            throw new AiClientException("AI_ERROR", "AI 서버 응답을 읽지 못했어요. 잠시 후 다시 시도해 주세요.", e);
        }
    }

    private static boolean hasCause(Throwable t, Class<? extends Throwable> type) {
        for (Throwable c = t; c != null; c = c.getCause()) {
            if (type.isInstance(c)) return true;
        }
        return false;
    }
}
