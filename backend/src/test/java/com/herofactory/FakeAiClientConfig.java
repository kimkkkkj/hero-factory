package com.herofactory;

import com.herofactory.ai.AiClient;
import com.herofactory.ai.AiClientException;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;

import javax.imageio.ImageIO;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicReference;

/** 테스트용 가짜 AI 클라이언트: ai 서버 없이 PNG를 돌려준다. fail 플래그로 장애를 흉내 낸다. */
@TestConfiguration
public class FakeAiClientConfig {

    public static class FakeAiClient implements AiClient {
        public final AtomicBoolean fail = new AtomicBoolean(false);
        public final AtomicReference<GenerateRequest> last = new AtomicReference<>();

        @Override
        public GenerateResult generate(GenerateRequest request) {
            last.set(request);
            if (fail.get()) {
                throw new AiClientException("AI_UNAVAILABLE", "지금은 AI 서버에 연결할 수 없어 이미지를 만들지 못했어요. 잠시 후 다시 시도해 주세요.");
            }
            return new GenerateResult(png(64, 64), "fake", "fake-model");
        }

        @Override
        public Recommendation recommend(String prompt, String mode) {
            return new Recommendation(List.of(prompt + " A", prompt + " B", prompt + " C"), "fake");
        }

        @Override
        public Map<String, Object> health() {
            return Map.of("status", "ok", "provider", "fake");
        }
    }

    public static byte[] png(int w, int h) {
        try {
            BufferedImage img = new BufferedImage(w, h, BufferedImage.TYPE_INT_ARGB);
            Graphics2D g = img.createGraphics();
            g.setColor(Color.BLUE);
            g.fillRect(0, 0, w, h);
            g.dispose();
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            ImageIO.write(img, "png", out);
            return out.toByteArray();
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    @Bean
    @Primary
    public FakeAiClient fakeAiClient() {
        return new FakeAiClient();
    }
}
