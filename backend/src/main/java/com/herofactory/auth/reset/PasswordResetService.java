package com.herofactory.auth.reset;

import com.herofactory.common.config.AppProperties;
import com.herofactory.common.exception.ApiException;
import com.herofactory.generation.DailyUsage;
import com.herofactory.generation.UsageLimitService;
import com.herofactory.user.User;
import com.herofactory.user.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Locale;
import java.util.Optional;

/**
 * 비밀번호 찾기.
 * 남용 방지: 가입 여부를 알려 주지 않고(항상 같은 응답), 같은 계정은 5분에 한 통 · 하루 3통,
 * IP 하나는 하루 10번까지만 요청할 수 있다. 링크는 30분짜리 일회용이고 새로 보내면 예전 링크는 못 쓴다.
 * 메일 설정(app.mail.provider)이 없으면 기능 전체가 꺼진다.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class PasswordResetService {

    static final Duration TTL = Duration.ofMinutes(30);
    static final Duration COOLDOWN = Duration.ofMinutes(5);
    static final int ACCOUNT_DAILY = 3;
    static final int IP_DAILY = 10;

    private final ObjectProvider<Mailer> mailer;
    private final UserRepository userRepository;
    private final PasswordResetTokenRepository tokens;
    private final UsageLimitService usage;
    private final PasswordEncoder passwordEncoder;
    private final AppProperties props;
    private final SecureRandom random = new SecureRandom();

    public boolean enabled() {
        return mailer.getIfAvailable() != null;
    }

    /** 재설정 메일 요청. 가입되지 않은 이메일이어도 똑같이 끝난다(가입 여부를 캐낼 수 없게). */
    @Transactional
    public void request(String email, String ip) {
        Mailer m = mailer.getIfAvailable();
        if (m == null) throw new ApiException(HttpStatus.NOT_FOUND, "RESET_OFF", "비밀번호 찾기를 지금은 이용할 수 없습니다.");
        if (!usage.tryTake(DailyUsage.Scope.PWIP, ip, IP_DAILY)) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "LIMIT_RESET",
                    "요청이 너무 많습니다. 내일 다시 시도해 주세요.");
        }
        Optional<User> found = userRepository.findByEmail(email.trim().toLowerCase(Locale.ROOT));
        if (found.isEmpty()) return;
        User u = found.get();
        if (u.isAdmin() || u.getEmail().equalsIgnoreCase(props.demo().email())) return;
        LocalDateTime now = LocalDateTime.now();
        boolean tooSoon = tokens.findTopByUserIdOrderByCreatedAtDesc(u.getId())
                .map(t -> t.getCreatedAt().isAfter(now.minus(COOLDOWN)))
                .orElse(false);
        if (tooSoon) return;
        if (!usage.tryTake(DailyUsage.Scope.PWMAIL, String.valueOf(u.getId()), ACCOUNT_DAILY)) return;

        byte[] raw = new byte[32];
        random.nextBytes(raw);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(raw);
        tokens.expireAll(u.getId(), now);
        tokens.save(new PasswordResetToken(u.getId(), sha256(token), now, now.plus(TTL)));

        String link = props.mail().publicUrl().replaceAll("/+$", "") + "/reset-password?token=" + token;
        m.send(u.getEmail(), "[HERO FACTORY] 비밀번호 재설정 안내", """
                %s님, 비밀번호 재설정을 요청하셨습니다.

                아래 링크에서 새 비밀번호를 정해 주세요. 링크는 30분 동안 한 번만 쓸 수 있습니다.
                %s

                직접 요청하지 않으셨다면 이 메일은 무시하셔도 됩니다. 비밀번호는 바뀌지 않습니다.
                """.formatted(u.getNickname(), link));
    }

    /** 링크의 토큰으로 새 비밀번호를 정한다. */
    @Transactional
    public void reset(String token, String password) {
        LocalDateTime now = LocalDateTime.now();
        PasswordResetToken t = tokens.findByTokenHash(sha256(token == null ? "" : token))
                .filter(x -> x.usable(now))
                .orElseThrow(() -> ApiException.badRequest("링크가 만료되었거나 이미 사용되었습니다. 비밀번호 찾기를 다시 요청해 주세요."));
        User u = userRepository.findById(t.getUserId()).orElseThrow(() -> ApiException.notFound("회원"));
        u.setPasswordHash(passwordEncoder.encode(password));
        t.use(now);
        tokens.expireAll(u.getId(), now);
    }

    /** 지난 링크 정리(하루 지난 것) */
    @Scheduled(cron = "0 40 4 * * *", zone = "Asia/Seoul")
    @Transactional
    public void cleanup() {
        int n = tokens.deleteExpiredBefore(LocalDateTime.now().minusDays(1));
        if (n > 0) log.info("지난 비밀번호 재설정 링크 {}개 정리", n);
    }

    static String sha256(String s) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(s.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
