package com.herofactory;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@Import(FakeAiClientConfig.class)
class StoreFlowTest extends ApiTestSupport {

    @Test
    void seededStoreIsBrowsable() throws Exception {
        mvc.perform(get("/api/products").param("category", "CHARACTER"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalElements").value(7));
        mvc.perform(get("/api/products").param("q", "슬라임"))
                .andExpect(jsonPath("$.data.items.length()").value(2));
        mvc.perform(get("/api/store/home")).andExpect(jsonPath("$.data.best.length()").value(8));
        JsonNode list = json(mvc.perform(get("/api/products").param("sort", "price_asc")));
        assertThat(list.at("/data/items/0/price").asInt()).isLessThanOrEqualTo(list.at("/data/items/1/price").asInt());
        String thumb = list.at("/data/items/0/thumbUrl").asText();
        mvc.perform(get(thumb.substring(0, thumb.indexOf('?'))).param("thumb", "1")).andExpect(status().isOk());
        mvc.perform(get("/api/notices")).andExpect(jsonPath("$.data.totalElements").value(4));
    }

    @Test
    void cartOrderMockPayDownload() throws Exception {
        String token = signup();
        long productId = json(mvc.perform(get("/api/products").param("category", "UI"))).at("/data/items/0/id").asLong();

        mvc.perform(auth(get("/api/me/products/" + productId + "/download"), token)).andExpect(status().isForbidden());

        mvc.perform(auth(post("/api/cart"), token).contentType(MediaType.APPLICATION_JSON)
                        .content(body(Map.of("productId", productId, "license", "COMMERCIAL", "quantity", 1))))
                .andExpect(jsonPath("$.data.count").value(1));
        mvc.perform(auth(post("/api/cart"), token).contentType(MediaType.APPLICATION_JSON)
                        .content(body(Map.of("productId", productId, "license", "", "quantity", 1))))
                .andExpect(status().isBadRequest());

        JsonNode order = json(mvc.perform(auth(post("/api/orders"), token).contentType(MediaType.APPLICATION_JSON)
                .content(body(Map.of("items", List.of(Map.of("productId", productId, "license", "COMMERCIAL", "quantity", 1)))))));
        long orderId = order.at("/data/id").asLong();
        assertThat(order.at("/data/status").asText()).isEqualTo("PENDING");

        mvc.perform(auth(post("/api/orders/" + orderId + "/pay"), token))
                .andExpect(jsonPath("$.data.status").value("PAID"))
                .andExpect(jsonPath("$.data.paymentMethod").value("MOCK"));
        mvc.perform(auth(get("/api/cart"), token)).andExpect(jsonPath("$.data.count").value(0));
        mvc.perform(auth(get("/api/me/products/" + productId + "/download"), token))
                .andExpect(status().isOk()).andExpect(content().contentType("image/png"));
        mvc.perform(auth(get("/api/products/" + productId), token)).andExpect(jsonPath("$.data.purchased").value(true));

        mvc.perform(auth(post("/api/products/" + productId + "/reviews"), token).contentType(MediaType.APPLICATION_JSON)
                .content(body(Map.of("rating", 5, "content", "좋아요")))).andExpect(status().isOk());
    }

    @Test
    void subscribeRaisesTierAndAllowsDownload() throws Exception {
        String token = signup();
        mvc.perform(auth(post("/api/subscriptions"), token).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"plan\":\"YEARLY\"}"))
                .andExpect(jsonPath("$.data.tier").value("SUBSCRIBER"))
                .andExpect(jsonPath("$.data.current.amount").value(132000));
        mvc.perform(auth(get("/api/users/me"), token)).andExpect(jsonPath("$.data.usage.limit").value(4));
        long productId = json(mvc.perform(get("/api/products").param("category", "OBJECT"))).at("/data/items/0/id").asLong();
        mvc.perform(auth(get("/api/me/products/" + productId + "/download"), token)).andExpect(status().isOk());
        mvc.perform(auth(post("/api/subscriptions"), token).contentType(MediaType.APPLICATION_JSON)
                .content("{\"plan\":\"MONTHLY\"}")).andExpect(status().isConflict());
    }

    @Test
    void sellRegister_adminApprove_thenVisible() throws Exception {
        String token = signup();
        long gen = json(mvc.perform(generation(token, "OBJECT", "보물상자"))).at("/data/id").asLong();
        waitDone(token, gen);
        long productId = json(mvc.perform(auth(post("/api/products"), token).contentType(MediaType.APPLICATION_JSON)
                .content(body(Map.of("generationId", gen, "title", "내가 만든 보물상자", "category", "OBJECT",
                        "price", 1000, "licenses", List.of("PERSONAL"))))))
                .at("/data/id").asLong();

        mvc.perform(get("/api/products/" + productId)).andExpect(status().isNotFound()); // 승인 전 비노출
        mvc.perform(auth(get("/api/admin/products").param("status", "PENDING"), token)).andExpect(status().isForbidden());

        String admin = adminToken();
        mvc.perform(auth(patch("/api/admin/products/" + productId + "/status"), admin).contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\":\"ON\"}")).andExpect(status().isOk());
        mvc.perform(get("/api/products/" + productId)).andExpect(status().isOk())
                .andExpect(jsonPath("$.data.title").value("내가 만든 보물상자"));
        mvc.perform(auth(get("/api/me/sales"), token)).andExpect(jsonPath("$.data[0].status").value("ON"));
        mvc.perform(auth(get("/api/notifications"), token))
                .andExpect(jsonPath("$.data.items[0].type").value("PRODUCT_APPROVED"));
    }

    @Test
    void adminDashboardAndManagement() throws Exception {
        String admin = adminToken();
        mvc.perform(auth(get("/api/admin/dashboard"), admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.modeRatio.OBJECT").exists());
        mvc.perform(auth(get("/api/admin/limits"), admin)).andExpect(jsonPath("$.data.freeDaily").value(2));

        String user = signup();
        long userId = json(mvc.perform(auth(get("/api/users/me"), user))).at("/data/id").asLong();
        mvc.perform(auth(patch("/api/admin/users/" + userId), admin).contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\":\"SUSPENDED\"}")).andExpect(jsonPath("$.data.status").value("SUSPENDED"));
        mvc.perform(auth(get("/api/users/me"), user)).andExpect(status().isUnauthorized());

        String asker = signup();
        long inquiryId = json(mvc.perform(auth(post("/api/inquiries"), asker).contentType(MediaType.APPLICATION_JSON)
                .content(body(Map.of("title", "환불 문의", "content", "환불 되나요?"))))).at("/data/id").asLong();
        mvc.perform(auth(post("/api/admin/inquiries/" + inquiryId + "/answer"), admin).contentType(MediaType.APPLICATION_JSON)
                .content("{\"answer\":\"데모라 결제되지 않았어요.\"}")).andExpect(jsonPath("$.data.status").value("ANSWERED"));

        long noticeId = json(mvc.perform(auth(post("/api/admin/notices"), admin).contentType(MediaType.APPLICATION_JSON)
                .content("{\"title\":\"점검\",\"content\":\"점검 안내\",\"pinned\":false}"))).at("/data/id").asLong();
        mvc.perform(get("/api/notices/" + noticeId)).andExpect(jsonPath("$.data.title").value("점검"));
        mvc.perform(auth(delete("/api/admin/notices/" + noticeId), admin)).andExpect(status().isOk());
    }

    @Test
    void demoLoginWorks() throws Exception {
        mvc.perform(post("/api/auth/demo"))
                .andExpect(jsonPath("$.data.user.demo").value(true))
                .andExpect(jsonPath("$.data.user.tier").value("FREE"));
    }
}
