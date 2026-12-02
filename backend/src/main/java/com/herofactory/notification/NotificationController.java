package com.herofactory.notification;

import com.herofactory.auth.AuthUser;
import com.herofactory.common.response.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService service;

    @GetMapping
    public ApiResponse<NotificationService.NotificationList> list(@AuthenticationPrincipal AuthUser me) {
        return ApiResponse.ok(service.list(me.id()));
    }

    @GetMapping("/unread-count")
    public ApiResponse<Map<String, Long>> unread(@AuthenticationPrincipal AuthUser me) {
        return ApiResponse.ok(Map.of("unread", service.unread(me.id())));
    }

    @PostMapping("/{id}/read")
    public ApiResponse<Void> read(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) {
        service.markRead(me.id(), id);
        return ApiResponse.ok();
    }

    @PostMapping("/read-all")
    public ApiResponse<Void> readAll(@AuthenticationPrincipal AuthUser me) {
        service.markAllRead(me.id());
        return ApiResponse.ok();
    }
}
