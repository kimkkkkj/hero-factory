package com.herofactory;

import com.herofactory.auth.reset.Mailer;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@Import({FakeAiClientConfig.class, PasswordResetFlowTest.Outbox.class})
class PasswordResetFlowTest extends ApiTestSupport {

    /** 보낸 메일을 모아 두는 가짜 메일러 */
    @TestConfiguration
    static class Outbox {
        static final List<String[]> sent = new CopyOnWriteArrayList<>();

        @Bean
        @Primary
        Mailer outboxMailer() {
            return (to, subject, body) -> sent.add(new String[]{to, subject, body});
        }
    }

    @BeforeEach
    void clear() {
        Outbox.sent.clear();
    }

    private String newEmail() throws Exception {
        String id = UUID.randomUUID().toString().substring(0, 8);
        String email = "r" + id + "@test.dev";
        mvc.perform(post("/api/auth/signup").contentType(MediaType.APPLICATION_JSON)
                        .content(body(Map.of("email", email, "password", "password123", "nickname", "r" + id))))
                .andExpect(status().isOk());
        return email;
    }

    private MockHttpServletRequestBuilder ask(String email, String ip) throws Exception {
        return post("/api/auth/password-reset").contentType(MediaType.APPLICATION_JSON)
                .header("X-Forwarded-For", ip).content(body(Map.of("email", email)));
    }

    private static String tokenIn(String mail) {
        Matcher m = Pattern.compile("reset-password[?]token=([A-Za-z0-9_-]+)").matcher(mail);
        assertThat(m.find()).isTrue();
        return m.group(1);
    }

    private MockHttpServletRequestBuilder confirm(String token, String password) throws Exception {
        return post("/api/auth/password-reset/confirm").contentType(MediaType.APPLICATION_JSON)
                .content(body(Map.of("token", token, "password", password)));
    }

    @Test
    void featureIsOnWhenAMailerExists() throws Exception {
        mvc.perform(get("/api/auth/password-reset")).andExpect(jsonPath("$.data.enabled").value(true));
    }

    @Test
    void resetFlow_oneTimeLink_thenLoginWithNewPassword() throws Exception {
        String email = newEmail();
        mvc.perform(ask(email.toUpperCase(), "10.9.0.1")).andExpect(status().isOk());
        assertThat(Outbox.sent).hasSize(1);
        assertThat(Outbox.sent.get(0)[0]).isEqualTo(email);
        assertThat(Outbox.sent.get(0)[2]).contains("http://test.local/herofactory/reset-password?token=");
        String token = tokenIn(Outbox.sent.get(0)[2]);

        mvc.perform(confirm(token, "short")).andExpect(status().isBadRequest());
        mvc.perform(confirm(token, "newpass456")).andExpect(status().isOk());
        // 같은 링크는 한 번만
        mvc.perform(confirm(token, "another789")).andExpect(status().isBadRequest());
        mvc.perform(confirm("made-up-token", "another789")).andExpect(status().isBadRequest());

        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content(body(Map.of("email", email, "password", "password123")))).andExpect(status().is4xxClientError());
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content(body(Map.of("email", email, "password", "newpass456")))).andExpect(status().isOk());
    }

    @Test
    void unknownEmail_looksTheSame_andSendsNothing() throws Exception {
        mvc.perform(ask("nobody-" + UUID.randomUUID() + "@test.dev", "10.9.0.2")).andExpect(status().isOk());
        mvc.perform(ask("demo@herofactory.dev", "10.9.0.2")).andExpect(status().isOk());
        mvc.perform(ask("admin@herofactory.dev", "10.9.0.2")).andExpect(status().isOk());
        assertThat(Outbox.sent).isEmpty();
    }

    @Test
    void sameAccountWithinFiveMinutes_sendsOnlyOnce() throws Exception {
        String email = newEmail();
        for (int i = 0; i < 4; i++) mvc.perform(ask(email, "10.9.0.3")).andExpect(status().isOk());
        assertThat(Outbox.sent).hasSize(1);
    }

    @Test
    void oneIpIsCappedPerDay() throws Exception {
        String ip = "10.9.1." + (int) (Math.random() * 250);
        for (int i = 0; i < 10; i++) {
            mvc.perform(ask("x" + i + "-" + UUID.randomUUID() + "@test.dev", ip)).andExpect(status().isOk());
        }
        mvc.perform(ask("one-more@test.dev", ip))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.error.code").value("LIMIT_RESET"));
    }

    @Test
    void forgedXRealIpDoesNotDodgeTheIpCap() throws Exception {
        String ip = "10.8.1." + (int) (Math.random() * 250);
        for (int i = 0; i < 10; i++) {
            mvc.perform(ask("y" + i + "-" + UUID.randomUUID() + "@test.dev", ip)
                            .header("X-Real-IP", "203.0.113." + i))
                    .andExpect(status().isOk());
        }
        mvc.perform(ask("forged@test.dev", ip).header("X-Real-IP", "198.51.100.7"))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.error.code").value("LIMIT_RESET"));
    }
}
