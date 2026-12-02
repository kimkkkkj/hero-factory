package com.herofactory;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@Import(FakeAiClientConfig.class)
class AdminFlowTest extends ApiTestSupport {

    @Test
    void adminDashboardAndManagement() throws Exception {
        String admin = adminToken();
        mvc.perform(auth(get("/api/admin/dashboard"), admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.modeRatio.OBJECT").exists());
        mvc.perform(auth(get("/api/admin/limits"), admin)).andExpect(jsonPath("$.data.userDaily").value(2));

        String user = signup();
        mvc.perform(auth(get("/api/admin/dashboard"), user)).andExpect(status().isForbidden());
        long userId = json(mvc.perform(auth(get("/api/users/me"), user))).at("/data/id").asLong();
        mvc.perform(auth(patch("/api/admin/users/" + userId), admin).contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\":\"SUSPENDED\"}")).andExpect(jsonPath("$.data.status").value("SUSPENDED"));
        mvc.perform(auth(get("/api/users/me"), user)).andExpect(status().isUnauthorized());
    }

    @Test
    void demoLoginWorks() throws Exception {
        mvc.perform(post("/api/auth/demo"))
                .andExpect(jsonPath("$.data.user.demo").value(true));
    }
}
