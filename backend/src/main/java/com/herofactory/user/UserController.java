package com.herofactory.user;

import com.herofactory.auth.AuthUser;
import com.herofactory.common.response.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    public record GuideRequest(boolean done) {}

    @GetMapping("/me")
    public ApiResponse<UserDto> me(@AuthenticationPrincipal AuthUser me) {
        return ApiResponse.ok(userService.me(me.id()));
    }

    /** 생성 페이지 가이드를 끝까지 봤는지 저장(다음부터 자동으로 안 뜸). */
    @PatchMapping("/me/guide")
    public ApiResponse<UserDto> guide(@AuthenticationPrincipal AuthUser me, @RequestBody GuideRequest req) {
        return ApiResponse.ok(userService.setGuideDone(me.id(), req.done()));
    }
}
