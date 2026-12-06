package com.herofactory.auth;

import com.herofactory.common.config.AppProperties;
import com.herofactory.common.exception.ApiException;
import com.herofactory.user.User;
import com.herofactory.user.UserDto;
import com.herofactory.user.UserRepository;
import com.herofactory.user.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider tokenProvider;
    private final UserService userService;
    private final AppProperties props;

    @Transactional
    public AuthController.TokenResponse signup(AuthController.SignupRequest req) {
        String email = req.email().trim().toLowerCase(Locale.ROOT);
        String nickname = req.nickname().trim();
        if (userRepository.existsByEmail(email)) {
            throw ApiException.conflict("이미 가입된 이메일입니다.");
        }
        if (userRepository.existsByNickname(nickname)) {
            throw ApiException.conflict("이미 사용 중인 닉네임입니다.");
        }
        User user = new User(email, passwordEncoder.encode(req.password()), nickname, User.Role.USER);
        user.markLogin();
        userRepository.save(user);
        return token(user);
    }

    @Transactional
    public AuthController.TokenResponse login(AuthController.LoginRequest req) {
        User user = userRepository.findByEmail(req.email().trim().toLowerCase(Locale.ROOT))
                .filter(u -> passwordEncoder.matches(req.password(), u.getPasswordHash()))
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "LOGIN_FAILED",
                        "이메일 또는 비밀번호가 올바르지 않습니다."));
        if (user.getStatus() == User.Status.SUSPENDED) {
            throw new ApiException(HttpStatus.FORBIDDEN, "SUSPENDED", "이용이 정지된 계정입니다. 고객센터로 문의해 주세요.");
        }
        user.markLogin();
        return token(user);
    }

    @Transactional(readOnly = true)
    public AuthController.TokenResponse demoLogin() {
        User demo = userRepository.findByEmail(props.demo().email())
                .orElseThrow(() -> new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "NO_DEMO",
                        "데모 계정이 준비되지 않았습니다. 잠시 후 다시 시도해 주세요."));
        if (demo.getStatus() != User.Status.ACTIVE) {
            throw new ApiException(HttpStatus.FORBIDDEN, "SUSPENDED", "데모 계정을 지금은 사용할 수 없습니다.");
        }
        return token(demo);
    }

    private AuthController.TokenResponse token(User user) {
        return new AuthController.TokenResponse(tokenProvider.issue(user.getId(), user.getRole().name()),
                userService.toDto(user));
    }
}
