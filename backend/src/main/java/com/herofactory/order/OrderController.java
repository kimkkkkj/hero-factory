package com.herofactory.order;

import com.herofactory.auth.AuthUser;
import com.herofactory.common.response.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderController {

    private final OrderService service;

    @PostMapping
    public ApiResponse<OrderService.OrderDto> create(@AuthenticationPrincipal AuthUser me,
                                                     @RequestBody OrderService.CreateRequest req) {
        return ApiResponse.ok(service.create(me, req));
    }

    /** 모의 결제(포트폴리오 데모 — 실제 결제되지 않음). */
    @PostMapping("/{id}/pay")
    public ApiResponse<OrderService.OrderDto> pay(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) {
        return ApiResponse.ok(service.pay(me, id));
    }

    @PostMapping("/{id}/cancel")
    public ApiResponse<OrderService.OrderDto> cancel(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) {
        return ApiResponse.ok(service.cancel(me, id));
    }

    @GetMapping
    public ApiResponse<List<OrderService.OrderDto>> mine(@AuthenticationPrincipal AuthUser me) {
        return ApiResponse.ok(service.mine(me));
    }

    @GetMapping("/{id}")
    public ApiResponse<OrderService.OrderDto> get(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) {
        return ApiResponse.ok(service.get(me, id));
    }
}
