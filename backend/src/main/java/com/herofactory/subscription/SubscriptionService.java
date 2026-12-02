package com.herofactory.subscription;

import com.herofactory.auth.AuthUser;
import com.herofactory.common.exception.ApiException;
import com.herofactory.notification.NotificationService;
import com.herofactory.order.payment.PaymentGateway;
import com.herofactory.user.User;
import com.herofactory.user.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class SubscriptionService {

    private final SubscriptionRepository repository;
    private final UserRepository userRepository;
    private final PaymentGateway paymentGateway;
    private final NotificationService notificationService;

    public record PlanDto(String plan, String name, int monthlyPrice, int totalPrice, String billing, int discountRate) {}

    public record SubscriptionDto(Long id, String plan, int amount, LocalDateTime startedAt, LocalDateTime endsAt, String status) {
        static SubscriptionDto of(Subscription s) {
            return new SubscriptionDto(s.getId(), s.getPlan().name(), s.getAmount(), s.getStartedAt(), s.getEndsAt(), s.getStatus().name());
        }
    }

    public record MySubscription(SubscriptionDto current, List<SubscriptionDto> history, String tier) {}

    /** 원본 구독 화면 요금제: 연간 ₩11,000/월(₩132,000/1년, -56%), 1개월 ₩25,000/월. */
    public static final List<PlanDto> PLANS = List.of(
            new PlanDto("YEARLY", "연간", 11000, 132000, "1년 단위 결제", 56),
            new PlanDto("MONTHLY", "1개월", 25000, 25000, "매월 결제", 0));

    public List<PlanDto> plans() {
        return PLANS;
    }

    @Transactional(readOnly = true)
    public MySubscription mine(AuthUser me) {
        User u = userRepository.findById(me.id()).orElseThrow(() -> ApiException.notFound("회원"));
        var history = repository.findByUserIdOrderByCreatedAtDesc(me.id());
        var current = history.stream()
                .filter(s -> s.getStatus() != Subscription.Status.EXPIRED && s.getEndsAt().isAfter(LocalDateTime.now()))
                .findFirst().map(SubscriptionDto::of).orElse(null);
        return new MySubscription(current, history.stream().map(SubscriptionDto::of).toList(), u.getTier().name());
    }

    @Transactional
    public MySubscription subscribe(AuthUser me, String planKey) {
        Subscription.Plan plan;
        try {
            plan = Subscription.Plan.valueOf(planKey == null ? "" : planKey.toUpperCase());
        } catch (IllegalArgumentException e) {
            throw ApiException.badRequest("요금제를 선택해 주세요.");
        }
        User u = userRepository.findById(me.id()).orElseThrow(() -> ApiException.notFound("회원"));
        boolean active = repository.findFirstByUserIdAndStatusInOrderByEndsAtDesc(me.id(), List.of(Subscription.Status.ACTIVE))
                .filter(s -> s.getEndsAt().isAfter(LocalDateTime.now())).isPresent();
        if (active) throw ApiException.conflict("이미 구독 중이에요.");
        PlanDto p = PLANS.stream().filter(x -> x.plan().equals(plan.name())).findFirst().orElseThrow();
        var result = paymentGateway.pay(new PaymentGateway.PaymentRequest("SUB-" + System.currentTimeMillis(),
                "히어로팩토리 " + p.name() + " 구독", p.totalPrice(), me.id()));
        if (!result.approved()) throw new ApiException(HttpStatus.PAYMENT_REQUIRED, "PAYMENT_FAILED", "결제가 승인되지 않았어요.");
        LocalDateTime now = LocalDateTime.now();
        repository.save(new Subscription(me.id(), plan, p.totalPrice(), now,
                plan == Subscription.Plan.YEARLY ? now.plusYears(1) : now.plusMonths(1)));
        u.setTier(User.Tier.SUBSCRIBER);
        notificationService.notify(me.id(), "SUBSCRIBED", "%s 구독이 시작되었어요. 생성 횟수가 확대되었어요!".formatted(p.name()), "/mypage");
        return mine(me);
    }

    /** 해지: 남은 기간까지는 혜택 유지, 만료 스케줄러가 등급을 되돌린다. */
    @Transactional
    public MySubscription cancel(AuthUser me) {
        Subscription s = repository.findFirstByUserIdAndStatusInOrderByEndsAtDesc(me.id(), List.of(Subscription.Status.ACTIVE))
                .orElseThrow(() -> ApiException.badRequest("해지할 구독이 없어요."));
        s.setStatus(Subscription.Status.CANCELLED);
        return mine(me);
    }

    @Scheduled(cron = "0 5 * * * *", zone = "Asia/Seoul")
    @Transactional
    public void expire() {
        var expired = repository.findByStatusInAndEndsAtBefore(
                List.of(Subscription.Status.ACTIVE, Subscription.Status.CANCELLED), LocalDateTime.now());
        for (Subscription s : expired) {
            s.setStatus(Subscription.Status.EXPIRED);
            userRepository.findById(s.getUserId()).ifPresent(u -> {
                boolean stillActive = repository.findFirstByUserIdAndStatusInOrderByEndsAtDesc(u.getId(),
                                List.of(Subscription.Status.ACTIVE, Subscription.Status.CANCELLED))
                        .filter(x -> x.getEndsAt().isAfter(LocalDateTime.now())).isPresent();
                if (!stillActive) u.setTier(User.Tier.FREE);
            });
        }
        if (!expired.isEmpty()) log.info("Expired {} subscriptions", expired.size());
    }
}
