package com.herofactory.generation;

import com.herofactory.common.config.AppProperties;
import com.herofactory.common.exception.ApiException;
import com.herofactory.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.ZoneId;

/**
 * 생성 비용 보호. 모든 상한은 여기(backend)에서만 검사하고, 통과한 요청만 ai 서버로 보낸다.
 * 회원당 하루 상한 → IP당 하루 상한 → 사이트 전체 하루 상한 순으로 검사하며,
 * 하나라도 넘으면 예외로 트랜잭션 전체(앞서 올린 카운트 포함)가 롤백된다. 관리자는 검사하지 않는다.
 */
@Service
@RequiredArgsConstructor
public class UsageLimitService {

    public static final ZoneId ZONE = ZoneId.of("Asia/Seoul");
    static final String GLOBAL_KEY = "ALL";

    private final DailyUsageRepository repository;
    private final UsageRowCreator rowCreator;
    private final AppProperties props;

    public static LocalDate today() {
        return LocalDate.now(ZONE);
    }

    public int limitFor(User user) {
        if (user.isAdmin()) return -1;
        return props.limits().userDaily();
    }

    public UsageDto usageOf(User user) {
        int used = count(DailyUsage.Scope.USER, String.valueOf(user.getId()), today());
        int limit = limitFor(user);
        if (limit < 0) return new UsageDto(used, -1, -1, true);
        return new UsageDto(used, limit, Math.max(0, limit - used), false);
    }

    public int count(DailyUsage.Scope scope, String key, LocalDate date) {
        return repository.findByScopeTypeAndScopeKeyAndUsageDate(scope, key, date)
                .map(DailyUsage::getUsedCount).orElse(0);
    }

    public int globalToday() {
        return count(DailyUsage.Scope.GLOBAL, GLOBAL_KEY, today());
    }

    @Transactional
    public void reserve(User user, String ip) {
        if (user.isAdmin()) return;
        LocalDate date = today();
        take(DailyUsage.Scope.USER, String.valueOf(user.getId()), date, limitFor(user), "LIMIT_USER",
                "오늘 생성 횟수(%d회)를 모두 사용했습니다. 자정(한국 시간)에 다시 채워집니다.".formatted(limitFor(user)));
        take(DailyUsage.Scope.IP, ip, date, props.limits().ipDaily(), "LIMIT_IP",
                "이 네트워크의 오늘 생성 횟수를 모두 사용했습니다. 자정(한국 시간) 이후에 다시 이용해 주세요.");
        take(DailyUsage.Scope.GLOBAL, GLOBAL_KEY, date, props.limits().globalDaily(), "LIMIT_GLOBAL",
                "오늘 준비된 생성량이 모두 소진되었습니다. 포트폴리오 데모라 하루 생성량을 제한하고 있습니다.");
    }

    /** ai 서버 장애 등으로 실패한 생성은 횟수를 돌려준다. */
    @Transactional
    public void refund(User user, String ip, LocalDate date) {
        if (user.isAdmin()) return;
        repository.decrement(DailyUsage.Scope.USER, String.valueOf(user.getId()), date);
        if (ip != null) repository.decrement(DailyUsage.Scope.IP, ip, date);
        repository.decrement(DailyUsage.Scope.GLOBAL, GLOBAL_KEY, date);
    }

    @Transactional
    public void reserveRecommend(User user) {
        if (user.isAdmin()) return;
        take(DailyUsage.Scope.REC, String.valueOf(user.getId()), today(), props.limits().recommendDaily(), "LIMIT_RECOMMEND",
                "오늘 추천 횟수를 모두 사용했습니다. 자정(한국 시간) 이후에 다시 이용해 주세요.");
    }

    /** 상한이 음수(-1 등)면 무제한: 세지도 막지도 않는다. */
    /** 오늘 상한 미만이면 1 올리고 true. 다 썼으면 false(예외 없이) */
    @Transactional
    public boolean tryTake(DailyUsage.Scope scope, String key, int limit) {
        LocalDate date = today();
        rowCreator.ensure(scope, key, date);
        return repository.incrementIfBelow(scope, key, date, limit) > 0;
    }

    private void take(DailyUsage.Scope scope, String key, LocalDate date, int limit, String code, String message) {
        if (limit < 0) return;
        rowCreator.ensure(scope, key, date);
        if (repository.incrementIfBelow(scope, key, date, limit) == 0) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, code, message);
        }
    }
}
