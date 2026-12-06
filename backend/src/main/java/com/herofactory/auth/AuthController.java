package com.herofactory.auth;

import com.herofactory.auth.reset.PasswordResetService;
import com.herofactory.common.response.ApiResponse;
import com.herofactory.common.util.ClientIp;
import jakarta.servlet.http.HttpServletRequest;
import com.herofactory.user.UserDto;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final PasswordResetService passwordReset;

    public record SignupRequest(
            @NotBlank(message = "이메일을 입력해 주세요.") @Email(message = "이메일 형식이 올바르지 않습니다.")
            @Size(max = 120, message = "이메일이 너무 깁니다.") String email,
            @NotBlank(message = "비밀번호를 입력해 주세요.")
            @Size(min = 8, max = 64, message = "비밀번호는 8~64자로 입력해 주세요.")
            @Pattern(regexp = "^(?=.*[A-Za-z])(?=.*\\d).+$", message = "비밀번호는 영문과 숫자를 함께 써 주세요.")
            String password,
            @NotBlank(message = "닉네임을 입력해 주세요.")
            @Size(min = 2, max = 12, message = "닉네임은 2~12자로 입력해 주세요.") String nickname) {}

    public record LoginRequest(
            @NotBlank(message = "이메일을 입력해 주세요.") String email,
            @NotBlank(message = "비밀번호를 입력해 주세요.") String password) {}

    public record TokenResponse(String accessToken, UserDto user) {}

    @PostMapping("/signup")
    public ApiResponse<TokenResponse> signup(@Valid @RequestBody SignupRequest req) {
        return ApiResponse.ok(authService.signup(req));
    }

    @PostMapping("/login")
    public ApiResponse<TokenResponse> login(@Valid @RequestBody LoginRequest req) {
        return ApiResponse.ok(authService.login(req));
    }

    public record ResetRequest(
            @NotBlank(message = "이메일을 입력해 주세요.") @Email(message = "이메일 형식이 올바르지 않습니다.")
            @Size(max = 120, message = "이메일이 너무 깁니다.") String email) {}

    public record ResetConfirm(
            @NotBlank(message = "링크가 올바르지 않습니다.") String token,
            @NotBlank(message = "새 비밀번호를 입력해 주세요.")
            @Size(min = 8, max = 64, message = "비밀번호는 8~64자로 입력해 주세요.")
            @Pattern(regexp = "^(?=.*[A-Za-z])(?=.*\\d).+$", message = "비밀번호는 영문과 숫자를 함께 써 주세요.")
            String password) {}

    public record ResetStatus(boolean enabled) {}

    /** 비밀번호 찾기를 쓸 수 있는지(메일 설정이 있을 때만). 로그인 화면이 링크를 보일지 정한다. */
    @GetMapping("/password-reset")
    public ApiResponse<ResetStatus> resetStatus() {
        return ApiResponse.ok(new ResetStatus(passwordReset.enabled()));
    }

    /** 재설정 메일 요청. 가입 여부와 관계없이 같은 응답을 돌려준다. */
    @PostMapping("/password-reset")
    public ApiResponse<Void> requestReset(@Valid @RequestBody ResetRequest req, HttpServletRequest http) {
        passwordReset.request(req.email(), ClientIp.of(http));
        return ApiResponse.ok();
    }

    @PostMapping("/password-reset/confirm")
    public ApiResponse<Void> confirmReset(@Valid @RequestBody ResetConfirm req) {
        passwordReset.reset(req.token(), req.password());
        return ApiResponse.ok();
    }

    /** 포트폴리오 방문자용: 비밀번호 없이 일반회원 데모 계정으로 로그인한다. */
    @PostMapping("/demo")
    public ApiResponse<TokenResponse> demo() {
        return ApiResponse.ok(authService.demoLogin());
    }
}
