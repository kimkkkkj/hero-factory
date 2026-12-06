package com.herofactory.user;

import com.herofactory.auth.AuthUser;
import com.herofactory.common.response.ApiResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.time.Duration;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    public record NicknameRequest(
            @NotBlank(message = "닉네임을 입력해 주세요.")
            @Size(min = 2, max = 12, message = "닉네임은 2~12자로 입력해 주세요.") String nickname) {}

    public record PasswordRequest(
            @NotBlank(message = "지금 비밀번호를 입력해 주세요.") String current,
            @NotBlank(message = "새 비밀번호를 입력해 주세요.")
            @Size(min = 8, max = 64, message = "비밀번호는 8~64자로 입력해 주세요.")
            @Pattern(regexp = "^(?=.*[A-Za-z])(?=.*\\d).+$", message = "비밀번호는 영문과 숫자를 함께 써 주세요.")
            String next) {}

    public record NotifyRequest(Boolean done, Boolean failed) {}

    public record WithdrawRequest(@NotBlank(message = "비밀번호를 입력해 주세요.") String password) {}

    @GetMapping("/me")
    public ApiResponse<UserDto> me(@AuthenticationPrincipal AuthUser me) {
        return ApiResponse.ok(userService.me(me.id()));
    }

    /** 닉네임 바꾸기(가입할 때와 같은 규칙, 다른 회원과 겹치면 안 됨). */
    @PatchMapping("/me")
    public ApiResponse<UserDto> rename(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody NicknameRequest req) {
        return ApiResponse.ok(userService.changeNickname(me.id(), req.nickname()));
    }

    /** 비밀번호 바꾸기: 지금 비밀번호가 맞아야 한다. */
    @PatchMapping("/me/password")
    public ApiResponse<UserDto> password(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody PasswordRequest req) {
        return ApiResponse.ok(userService.changePassword(me.id(), req.current(), req.next()));
    }

    /** 알림 받기 설정 */
    @PatchMapping("/me/notifications")
    public ApiResponse<UserDto> notifications(@AuthenticationPrincipal AuthUser me, @RequestBody NotifyRequest req) {
        return ApiResponse.ok(userService.changeNotify(me.id(), req.done(), req.failed()));
    }

    /** 프로필 사진 올리기(PNG · JPG · WebP, 5MB 이하). 가운데를 정사각형으로 잘라 저장한다. */
    @PutMapping(value = "/me/avatar", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<UserDto> uploadAvatar(@AuthenticationPrincipal AuthUser me, @RequestParam("file") MultipartFile file) throws IOException {
        return ApiResponse.ok(userService.changeAvatar(me.id(), file.getBytes()));
    }

    @DeleteMapping("/me/avatar")
    public ApiResponse<UserDto> removeAvatar(@AuthenticationPrincipal AuthUser me) {
        return ApiResponse.ok(userService.removeAvatar(me.id()));
    }

    /** 내 프로필 사진(로그인 필요). 주소에 버전이 붙어 바뀌면 새로 받으므로 오래 캐시해도 된다. */
    @GetMapping("/me/avatar")
    public ResponseEntity<byte[]> avatar(@AuthenticationPrincipal AuthUser me) {
        return ResponseEntity.ok()
                .contentType(MediaType.IMAGE_PNG)
                .cacheControl(CacheControl.maxAge(Duration.ofDays(30)).cachePrivate())
                .body(userService.avatar(me.id()));
    }

    /** 회원 탈퇴: 비밀번호 확인 후 계정과 만든 결과를 모두 지운다. */
    @DeleteMapping("/me")
    public ApiResponse<Void> withdraw(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody WithdrawRequest req) {
        userService.withdraw(me.id(), req.password());
        return ApiResponse.ok();
    }
}
