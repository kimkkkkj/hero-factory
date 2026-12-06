package com.herofactory;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@Import(FakeAiClientConfig.class)
class GenerationFlowTest extends ApiTestSupport {

    @AfterEach
    void reset() {
        fakeAi.fail.set(false);
    }

    @Test
    void guestCannotGenerate() throws Exception {
        mvc.perform(multipart("/api/generations").param("mode", "OBJECT").param("prompt", "기사"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.error.message").value("로그인이 필요합니다."));
    }

    @Test
    void objectWithSketchAndPrompt_succeeds_thenShareAndUnshare() throws Exception {
        String token = signup();
        JsonNode created = json(mvc.perform(generation(token, "OBJECT", "칼을 들고 있는 사람의 모습, 흰색 바탕")
                        .file(sketch()).param("style", "pixel").param("styleLevel", "70").param("seed", "1234"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("QUEUED")));
        long id = created.at("/data/id").asLong();

        JsonNode done = waitDone(token, id);
        assertThat(done.path("status").asText()).isEqualTo("SUCCEEDED");
        assertThat(done.path("seed").asLong()).isEqualTo(1234);
        assertThat(done.path("provider").asText()).startsWith("fake");
        assertThat(fakeAi.last.get().sketchPng()).isNotNull();
        assertThat(fakeAi.last.get().style()).isEqualTo("pixel");

        mvc.perform(auth(get("/api/generations/" + id + "/image"), token))
                .andExpect(status().isOk()).andExpect(content().contentType("image/png"));
        mvc.perform(auth(get("/api/generations/" + id + "/image").param("variant", "thumb"), token))
                .andExpect(status().isOk());

        // 다른 사람은 내 결과를 볼 수 없다
        String other = signup();
        mvc.perform(auth(get("/api/generations/" + id), other)).andExpect(status().isNotFound());

        // 공유 켜기 → 비로그인 조회 가능
        String shareToken = json(mvc.perform(auth(patch("/api/generations/" + id + "/share"), token)
                .contentType(MediaType.APPLICATION_JSON).content("{\"enabled\":true}"))).at("/data/shareToken").asText();
        mvc.perform(get("/api/share/" + shareToken)).andExpect(status().isOk())
                .andExpect(jsonPath("$.data.prompt").value("칼을 들고 있는 사람의 모습, 흰색 바탕"));
        mvc.perform(get("/api/share/" + shareToken + "/image")).andExpect(status().isOk());

        // 공유 끄기 → 404
        mvc.perform(auth(patch("/api/generations/" + id + "/share"), token)
                .contentType(MediaType.APPLICATION_JSON).content("{\"enabled\":false}")).andExpect(status().isOk());
        mvc.perform(get("/api/share/" + shareToken)).andExpect(status().isNotFound());

        // 알림 쌓임
        mvc.perform(auth(get("/api/notifications"), token))
                .andExpect(jsonPath("$.data.items[0].type").value("GENERATION_DONE"));
    }

    @Test
    void emptyObjectInput_isRejectedWithKoreanMessage() throws Exception {
        String token = signup();
        mvc.perform(generation(token, "OBJECT", ""))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("EMPTY_INPUT"))
                .andExpect(jsonPath("$.error.message").value("이미지를 생성하려면 캔버스에 그림을 그리거나 설명을 입력해 주세요."));
        mvc.perform(generation(token, "SPRITE", " "))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("EMPTY_INPUT"));
    }

    @Test
    void spriteAndUi_acceptSketch_evenWithoutPrompt() throws Exception {
        String token = adminToken();
        long sprite = json(mvc.perform(generation(token, "SPRITE", "").file(sketch()).param("cols", "4").param("rows", "2")))
                .at("/data/id").asLong();
        assertThat(waitDone(token, sprite).path("status").asText()).isEqualTo("SUCCEEDED");
        assertThat(fakeAi.last.get().mode()).isEqualTo("sprite");
        assertThat(fakeAi.last.get().sketchPng()).isNotNull();

        long ui = json(mvc.perform(generation(token, "UI", "판타지 HUD").file(sketch()))).at("/data/id").asLong();
        assertThat(waitDone(token, ui).path("hasSketch").asBoolean()).isTrue();
        assertThat(fakeAi.last.get().sketchPng()).isNotNull();
    }

    @Test
    void invalidUploadIsRejected() throws Exception {
        String token = signup();
        var bad = new MockMultipartFile("sketch", "a.png", "image/png", "not an image at all".getBytes());
        mvc.perform(generation(token, "OBJECT", "기사").file(bad))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.message").value("PNG, JPG, WebP 이미지만 올릴 수 있습니다."));
    }

    @Test
    void spriteUiAnimationModes_carryOptions() throws Exception {
        String token = adminToken(); // 관리자는 상한 없음
        long sprite = json(mvc.perform(generation(token, "SPRITE", "기사 캐릭터").param("cols", "4").param("rows", "4")))
                .at("/data/id").asLong();
        assertThat(waitDone(token, sprite).at("/options/cols").asInt()).isEqualTo(4);
        assertThat(fakeAi.last.get().mode()).isEqualTo("sprite");
        assertThat(fakeAi.last.get().sketchPng()).isNull();

        long ui = json(mvc.perform(generation(token, "UI", "판타지 RPG 버튼과 HP 바"))).at("/data/id").asLong();
        assertThat(waitDone(token, ui).path("status").asText()).isEqualTo("SUCCEEDED");

        long obj = json(mvc.perform(generation(token, "OBJECT", "슬라임"))).at("/data/id").asLong();
        waitDone(token, obj);
        JsonNode anim = waitDone(token, json(mvc.perform(generation(token, "ANIMATION", "통통 튀는 슬라임")
                .param("action", "jump").param("frames", "8").param("baseGenerationId", String.valueOf(obj))))
                .at("/data/id").asLong());
        assertThat(anim.at("/options/action").asText()).isEqualTo("jump");
        assertThat(anim.at("/options/rows").asInt()).isEqualTo(2);
        assertThat(fakeAi.last.get().sketchPng()).isNotNull(); // 기준 캐릭터 이미지가 전달됨
    }

    @Test
    void dailyLimit_blocksAfterFreeQuota_andFailedGenerationIsRefunded() throws Exception {
        String token = signup(); // 테스트 프로필: 일반회원 하루 2회
        fakeAi.fail.set(true);
        long failed = json(mvc.perform(generation(token, "OBJECT", "실패할 요청"))).at("/data/id").asLong();
        JsonNode f = waitDone(token, failed);
        assertThat(f.path("status").asText()).isEqualTo("FAILED");
        assertThat(f.path("error").asText()).contains("AI 서버에 연결할 수 없어");
        fakeAi.fail.set(false);

        // 실패분은 환불되어 2회 모두 사용 가능
        mvc.perform(generation(token, "OBJECT", "첫 번째")).andExpect(status().isOk());
        mvc.perform(generation(token, "OBJECT", "두 번째")).andExpect(status().isOk());
        mvc.perform(generation(token, "OBJECT", "세 번째"))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.error.code").value("LIMIT_USER"));

        mvc.perform(auth(get("/api/users/me"), token))
                .andExpect(jsonPath("$.data.usage.remaining").value(0))
                .andExpect(jsonPath("$.data.usage.limit").value(2));
    }

    @Test
    void recommend() throws Exception {
        String token = signup();
        mvc.perform(auth(post("/api/generations/recommend"), token).contentType(MediaType.APPLICATION_JSON)
                        .content(body(Map.of("prompt", "기사", "mode", "OBJECT"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.suggestions.length()").value(3));
    }

    @Test
    void changeNicknameAndPassword() throws Exception {
        String token = signup();
        String other = signup();
        String taken = json(mvc.perform(auth(get("/api/users/me"), other))).at("/data/nickname").asText();
        String name = "새이름" + (int) (Math.random() * 1000);

        mvc.perform(auth(patch("/api/users/me"), token).contentType(MediaType.APPLICATION_JSON)
                        .content(body(Map.of("nickname", " " + name + " "))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nickname").value(name));
        mvc.perform(auth(patch("/api/users/me"), token).contentType(MediaType.APPLICATION_JSON)
                        .content(body(Map.of("nickname", taken))))
                .andExpect(status().isConflict());
        mvc.perform(auth(patch("/api/users/me"), token).contentType(MediaType.APPLICATION_JSON)
                        .content(body(Map.of("nickname", "a"))))
                .andExpect(status().isBadRequest());

        mvc.perform(auth(patch("/api/users/me/password"), token).contentType(MediaType.APPLICATION_JSON)
                        .content(body(Map.of("current", "wrong1234", "next", "newpass123"))))
                .andExpect(status().isBadRequest());
        mvc.perform(auth(patch("/api/users/me/password"), token).contentType(MediaType.APPLICATION_JSON)
                        .content(body(Map.of("current", "password123", "next", "short"))))
                .andExpect(status().isBadRequest());
        mvc.perform(auth(patch("/api/users/me/password"), token).contentType(MediaType.APPLICATION_JSON)
                        .content(body(Map.of("current", "password123", "next", "newpass123"))))
                .andExpect(status().isOk());

        String email = json(mvc.perform(auth(get("/api/users/me"), token))).at("/data/email").asText();
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(body(Map.of("email", email, "password", "newpass123"))))
                .andExpect(status().isOk());
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(body(Map.of("email", email, "password", "password123"))))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void notifyPrefsAndLoginTime() throws Exception {
        String token = signup();
        JsonNode me = json(mvc.perform(auth(get("/api/users/me"), token)));
        assertThat(me.at("/data/lastLoginAt").isNull()).isFalse();
        assertThat(me.at("/data/notifyDone").asBoolean()).isTrue();

        mvc.perform(auth(patch("/api/users/me/notifications"), token).contentType(MediaType.APPLICATION_JSON)
                        .content(body(Map.of("done", false))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.notifyDone").value(false))
                .andExpect(jsonPath("$.data.notifyFailed").value(true));

        long id = json(mvc.perform(generation(token, "OBJECT", "나무 상자"))).at("/data/id").asLong();
        waitDone(token, id);
        mvc.perform(auth(get("/api/notifications"), token))
                .andExpect(jsonPath("$.data.items.length()").value(0));

        String email = me.at("/data/email").asText();
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content(body(Map.of("email", email, "password", "password123")))).andExpect(status().isOk());
        JsonNode after = json(mvc.perform(auth(get("/api/users/me"), token)));
        assertThat(after.at("/data/prevLoginAt").asText()).isEqualTo(me.at("/data/lastLoginAt").asText());
    }

    @Test
    void avatarUploadCropsToSquare_thenRemove() throws Exception {
        String token = signup();
        mvc.perform(auth(get("/api/users/me/avatar"), token)).andExpect(status().isNotFound());
        var bad = new MockMultipartFile("file", "a.png", "image/png", "not an image at all".getBytes());
        mvc.perform(auth(multipart("/api/users/me/avatar").file(bad).with(r -> { r.setMethod("PUT"); return r; }), token))
                .andExpect(status().isBadRequest());
        var wide = new MockMultipartFile("file", "a.png", "image/png", FakeAiClientConfig.png(600, 300));
        JsonNode up = json(mvc.perform(auth(multipart("/api/users/me/avatar").file(wide).with(r -> { r.setMethod("PUT"); return r; }), token)));
        String version = up.at("/data/avatar").asText();
        assertThat(version).isNotBlank();
        byte[] img = mvc.perform(auth(get("/api/users/me/avatar"), token))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray();
        var read = javax.imageio.ImageIO.read(new java.io.ByteArrayInputStream(img));
        assertThat(read.getWidth()).isEqualTo(256);
        assertThat(read.getHeight()).isEqualTo(256);
        JsonNode me = json(mvc.perform(auth(get("/api/users/me"), token)));
        assertThat(me.at("/data/avatar").asText()).isEqualTo(version);
        JsonNode removed = json(mvc.perform(auth(delete("/api/users/me/avatar"), token)));
        assertThat(removed.at("/data/avatar").asText("")).isIn("", "null"); // null 이면 응답에서 빠진다
        mvc.perform(auth(get("/api/users/me/avatar"), token)).andExpect(status().isNotFound());
    }

    @Test
    void exportAllResultsAsZip() throws Exception {
        String token = signup();
        mvc.perform(auth(get("/api/generations/export"), token)).andExpect(status().isNotFound());
        long a = json(mvc.perform(generation(token, "OBJECT", "나무 상자"))).at("/data/id").asLong();
        long b = json(mvc.perform(generation(token, "UI", "체력 바"))).at("/data/id").asLong();
        waitDone(token, a);
        waitDone(token, b);
        byte[] zip = mvc.perform(auth(get("/api/generations/export"), token))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", "application/zip"))
                .andReturn().getResponse().getContentAsByteArray();
        int entries = 0;
        try (var in = new java.util.zip.ZipInputStream(new java.io.ByteArrayInputStream(zip))) {
            while (in.getNextEntry() != null) entries++;
        }
        assertThat(entries).isEqualTo(2);
    }

    @Test
    void withdrawRemovesAccountAndResults() throws Exception {
        String token = signup();
        long id = json(mvc.perform(generation(token, "OBJECT", "나무 상자"))).at("/data/id").asLong();
        waitDone(token, id);
        String email = json(mvc.perform(auth(get("/api/users/me"), token))).at("/data/email").asText();

        mvc.perform(auth(delete("/api/users/me"), token).contentType(MediaType.APPLICATION_JSON)
                        .content(body(Map.of("password", "wrong1234"))))
                .andExpect(status().isBadRequest());
        mvc.perform(auth(delete("/api/users/me"), adminToken()).contentType(MediaType.APPLICATION_JSON)
                        .content(body(Map.of("password", "admin1234!"))))
                .andExpect(status().isForbidden());

        mvc.perform(auth(delete("/api/users/me"), token).contentType(MediaType.APPLICATION_JSON)
                        .content(body(Map.of("password", "password123"))))
                .andExpect(status().isOk());

        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(body(Map.of("email", email, "password", "password123"))))
                .andExpect(status().isUnauthorized());
        String other = signup();
        mvc.perform(auth(get("/api/generations/" + id), other)).andExpect(status().is4xxClientError());
    }

    @Test
    void historyListDelete() throws Exception {
        String token = signup();
        long id = json(mvc.perform(generation(token, "UI", "인벤토리 슬롯"))).at("/data/id").asLong();
        waitDone(token, id);
        mvc.perform(auth(get("/api/generations").param("mode", "UI"), token))
                .andExpect(jsonPath("$.data.items[0].id").value(id));
        mvc.perform(auth(get("/api/generations").param("mode", "OBJECT"), token))
                .andExpect(jsonPath("$.data.totalElements").value(0));
        // 설명으로 찾기: 대소문자 · 앞뒤 공백 무시, 없는 말이면 0건, 와일드카드(%)는 아무 글자로 맞지 않는다
        mvc.perform(auth(get("/api/generations").param("q", " 슬롯 "), token))
                .andExpect(jsonPath("$.data.items[0].id").value(id));
        mvc.perform(auth(get("/api/generations").param("q", "드래곤"), token))
                .andExpect(jsonPath("$.data.totalElements").value(0));
        mvc.perform(auth(get("/api/generations").param("q", "인%롯"), token))
                .andExpect(jsonPath("$.data.totalElements").value(0));
        // 설명 없이 스케치로 만든 것은 화면 이름('캐릭터 스케치')으로 찾힌다
        long sk = json(mvc.perform(generation(token, "OBJECT", null).file(sketch()))).at("/data/id").asLong();
        waitDone(token, sk);
        mvc.perform(auth(get("/api/generations").param("q", "캐릭터 스케치"), token))
                .andExpect(jsonPath("$.data.totalElements").value(1))
                .andExpect(jsonPath("$.data.items[0].id").value(sk));
        mvc.perform(auth(get("/api/generations").param("q", "스케치"), token))
                .andExpect(jsonPath("$.data.totalElements").value(1));
        mvc.perform(auth(delete("/api/generations/" + id), token)).andExpect(status().isOk());
        mvc.perform(auth(get("/api/generations/" + id), token)).andExpect(status().isNotFound());
    }
}
