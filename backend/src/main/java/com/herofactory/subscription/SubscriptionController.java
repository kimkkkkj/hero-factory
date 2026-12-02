package com.herofactory.subscription;

import com.herofactory.auth.AuthUser;
import com.herofactory.common.response.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/subscriptions")
@RequiredArgsConstructor
public class SubscriptionController {

    private final SubscriptionService service;

    public record SubscribeRequest(String plan) {}

    @GetMapping("/plans")
    public ApiResponse<List<SubscriptionService.PlanDto>> plans() {
        return ApiResponse.ok(service.plans());
    }

    @GetMapping("/me")
    public ApiResponse<SubscriptionService.MySubscription> me(@AuthenticationPrincipal AuthUser me) {
        return ApiResponse.ok(service.mine(me));
    }

    /** 모의 결제로 구독 시작(포트폴리오 데모 — 실제 결제되지 않음). */
    @PostMapping
    public ApiResponse<SubscriptionService.MySubscription> subscribe(@AuthenticationPrincipal AuthUser me,
                                                                     @RequestBody SubscribeRequest req) {
        return ApiResponse.ok(service.subscribe(me, req.plan()));
    }

    @PostMapping("/cancel")
    public ApiResponse<SubscriptionService.MySubscription> cancel(@AuthenticationPrincipal AuthUser me) {
        return ApiResponse.ok(service.cancel(me));
    }
}
