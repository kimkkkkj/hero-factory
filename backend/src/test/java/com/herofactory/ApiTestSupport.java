package com.herofactory;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.MockMultipartHttpServletRequestBuilder;

import java.util.Map;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;

public abstract class ApiTestSupport {

    @Autowired
    protected MockMvc mvc;
    @Autowired
    protected ObjectMapper om;
    @Autowired
    protected FakeAiClientConfig.FakeAiClient fakeAi;

    protected String signup() throws Exception {
        String id = UUID.randomUUID().toString().substring(0, 8);
        var body = Map.of("email", "u" + id + "@test.dev", "password", "password123", "nickname", "n" + id);
        JsonNode res = json(mvc.perform(post("/api/auth/signup").contentType(MediaType.APPLICATION_JSON)
                .content(om.writeValueAsString(body))));
        return res.at("/data/accessToken").asText();
    }

    protected String adminToken() throws Exception {
        var body = Map.of("email", "admin@herofactory.dev", "password", "admin1234!");
        return json(mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content(om.writeValueAsString(body)))).at("/data/accessToken").asText();
    }

    protected MockHttpServletRequestBuilder auth(MockHttpServletRequestBuilder b, String token) {
        return b.header("Authorization", "Bearer " + token);
    }

    protected MockMultipartHttpServletRequestBuilder generation(String token, String mode, String prompt) {
        MockMultipartHttpServletRequestBuilder b = multipart("/api/generations");
        b.param("mode", mode);
        if (prompt != null) b.param("prompt", prompt);
        b.header("Authorization", "Bearer " + token);
        b.header("X-Forwarded-For", "10.0." + (int) (Math.random() * 250) + "." + (int) (Math.random() * 250));
        return b;
    }

    protected MockMultipartFile sketch() {
        return new MockMultipartFile("sketch", "sketch.png", "image/png", FakeAiClientConfig.png(32, 32));
    }

    protected JsonNode json(ResultActions actions) throws Exception {
        return om.readTree(actions.andReturn().getResponse().getContentAsString());
    }

    protected String body(Object o) throws Exception {
        return om.writeValueAsString(o);
    }

    /** 비동기 생성이 끝날 때까지 폴링. */
    protected JsonNode waitDone(String token, long id) throws Exception {
        for (int i = 0; i < 100; i++) {
            JsonNode g = json(mvc.perform(auth(get("/api/generations/" + id), token))).path("data");
            String s = g.path("status").asText();
            if (s.equals("SUCCEEDED") || s.equals("FAILED")) return g;
            Thread.sleep(50);
        }
        throw new AssertionError("generation did not finish");
    }
}
