package com.herofactory.admin;

import com.herofactory.ai.AiClient;
import com.herofactory.common.config.AppProperties;
import com.herofactory.common.exception.ApiException;
import com.herofactory.common.response.ApiResponse;
import com.herofactory.common.response.PageResponse;
import com.herofactory.generation.Generation;
import com.herofactory.generation.GenerationRepository;
import com.herofactory.generation.GenerationService;
import com.herofactory.generation.UsageLimitService;
import com.herofactory.inquiry.Inquiry;
import com.herofactory.inquiry.InquiryRepository;
import com.herofactory.notification.NotificationService;
import com.herofactory.order.Order;
import com.herofactory.order.OrderRepository;
import com.herofactory.product.Product;
import com.herofactory.product.ProductDtos;
import com.herofactory.product.ProductRepository;
import com.herofactory.product.ProductService;
import com.herofactory.subscription.Subscription;
import com.herofactory.subscription.SubscriptionRepository;
import com.herofactory.user.User;
import com.herofactory.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.stream.Collectors;

/** 관리자 전용(/api/admin/**, ROLE_ADMIN). */
@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminController {

    private final UserRepository userRepository;
    private final GenerationRepository generationRepository;
    private final GenerationService generationService;
    private final ProductRepository productRepository;
    private final ProductService productService;
    private final OrderRepository orderRepository;
    private final InquiryRepository inquiryRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final UsageLimitService usageLimitService;
    private final NotificationService notificationService;
    private final AiClient aiClient;
    private final AppProperties props;

    public record Dashboard(long todayGenerations, long todayFailed, double failRate, Map<String, Long> modeRatio,
                            long totalUsers, long todaySignups, long subscribers, long paidOrders, long todayOrders,
                            long todayRevenue, long pendingProducts, long waitingInquiries, int globalUsedToday,
                            int globalLimit) {}

    @GetMapping("/dashboard")
    @Transactional(readOnly = true)
    public ApiResponse<Dashboard> dashboard() {
        LocalDateTime today = UsageLimitService.today().atStartOfDay();
        long gens = generationRepository.countByCreatedAtGreaterThanEqual(today);
        long failed = generationRepository.countByCreatedAtGreaterThanEqualAndStatus(today, Generation.Status.FAILED);
        Map<String, Long> ratio = new LinkedHashMap<>();
        for (Generation.Mode m : Generation.Mode.values()) ratio.put(m.name(), 0L);
        generationRepository.countByModeSince(today).forEach(r -> ratio.put(((Generation.Mode) r[0]).name(), (Long) r[1]));
        return ApiResponse.ok(new Dashboard(gens, failed, gens == 0 ? 0 : Math.round(failed * 1000.0 / gens) / 10.0, ratio,
                userRepository.count(), userRepository.countByCreatedAtGreaterThanEqual(today),
                subscriptionRepository.countByStatus(Subscription.Status.ACTIVE),
                orderRepository.countByStatus(Order.Status.PAID),
                orderRepository.countByStatusAndPaidAtGreaterThanEqual(Order.Status.PAID, today),
                orderRepository.revenueSince(today), productRepository.countByStatus(Product.Status.PENDING),
                inquiryRepository.countByStatus(Inquiry.Status.WAITING), usageLimitService.globalToday(),
                props.limits().globalDaily()));
    }

    // ---------- 회원 ----------

    public record AdminUser(Long id, String email, String nickname, String role, String tier, String status,
                            LocalDateTime createdAt) {}

    public record UserPatch(String tier, String status) {}

    @GetMapping("/users")
    @Transactional(readOnly = true)
    public ApiResponse<PageResponse<AdminUser>> users(@RequestParam(required = false) String q,
                                                      @RequestParam(defaultValue = "0") int page) {
        var p = userRepository.search(q == null || q.isBlank() ? null : q.trim(),
                PageRequest.of(Math.max(0, page), 20, Sort.by(Sort.Direction.DESC, "createdAt")));
        return ApiResponse.ok(PageResponse.of(p, this::adminUser));
    }

    @PatchMapping("/users/{id}")
    @Transactional
    public ApiResponse<AdminUser> patchUser(@PathVariable Long id, @RequestBody UserPatch req) {
        User u = userRepository.findById(id).orElseThrow(() -> ApiException.notFound("회원"));
        if (u.isAdmin() && req.status() != null) throw ApiException.badRequest("관리자 계정은 정지할 수 없습니다.");
        try {
            if (req.tier() != null) u.setTier(User.Tier.valueOf(req.tier().toUpperCase()));
            if (req.status() != null) u.setStatus(User.Status.valueOf(req.status().toUpperCase()));
        } catch (IllegalArgumentException e) {
            throw ApiException.badRequest("변경할 값이 올바르지 않습니다.");
        }
        return ApiResponse.ok(adminUser(u));
    }

    private AdminUser adminUser(User u) {
        return new AdminUser(u.getId(), u.getEmail(), u.getNickname(), u.getRole().name(), u.getTier().name(),
                u.getStatus().name(), u.getCreatedAt());
    }

    // ---------- 상품 ----------

    public record AdminProduct(ProductDtos.ProductCard product, String seller, Long generationId) {}

    public record StatusPatch(String status) {}

    @GetMapping("/products")
    @Transactional(readOnly = true)
    public ApiResponse<PageResponse<AdminProduct>> products(@RequestParam(required = false) String status,
                                                            @RequestParam(defaultValue = "0") int page) {
        Product.Status s = status == null || status.isBlank() ? null : Product.Status.valueOf(status.toUpperCase());
        var p = productRepository.adminSearch(s, PageRequest.of(Math.max(0, page), 20, Sort.by(Sort.Direction.DESC, "createdAt", "id")));
        var thumbs = productService.thumbs(p.getContent());
        var sellers = userRepository.findAllById(p.getContent().stream().map(Product::getSellerId).collect(Collectors.toSet()))
                .stream().collect(Collectors.toMap(User::getId, User::getNickname));
        return ApiResponse.ok(PageResponse.of(p, x -> new AdminProduct(productService.card(x, thumbs.get(x.getId())),
                sellers.getOrDefault(x.getSellerId(), "-"), x.getGenerationId())));
    }

    /** 판매 등록 승인(ON)·숨김(HIDDEN)·대기(PENDING). 승인되면 판매자에게 알림. */
    @PatchMapping("/products/{id}/status")
    @Transactional
    public ApiResponse<Void> productStatus(@PathVariable Long id, @RequestBody StatusPatch req) {
        Product p = productRepository.findById(id).orElseThrow(() -> ApiException.notFound("상품"));
        Product.Status next;
        try {
            next = Product.Status.valueOf(req.status().toUpperCase());
        } catch (Exception e) {
            throw ApiException.badRequest("상태 값이 올바르지 않습니다.");
        }
        Product.Status prev = p.getStatus();
        p.setStatus(next);
        if (prev == Product.Status.PENDING && next == Product.Status.ON) {
            notificationService.notify(p.getSellerId(), "PRODUCT_APPROVED",
                    "판매 등록한 '%s' 상품이 승인되어 상점에 노출되었어요.".formatted(p.getTitle()), "/store/products/" + p.getId());
        }
        return ApiResponse.ok();
    }

    // ---------- 생성 기록 / 상한 ----------

    public record AdminGeneration(Long id, Long userId, String nickname, String mode, String prompt, String status,
                                  String error, String provider, Integer durationMs, String clientIp,
                                  LocalDateTime createdAt) {}

    @GetMapping("/generations")
    @Transactional(readOnly = true)
    public ApiResponse<PageResponse<AdminGeneration>> generations(@RequestParam(required = false) String status,
                                                                  @RequestParam(required = false) String mode,
                                                                  @RequestParam(defaultValue = "0") int page) {
        Generation.Status s = status == null || status.isBlank() ? null : Generation.Status.valueOf(status.toUpperCase());
        Generation.Mode m = mode == null || mode.isBlank() ? null : GenerationService.parseMode(mode);
        var p = generationRepository.search(s, m, PageRequest.of(Math.max(0, page), 20, Sort.by(Sort.Direction.DESC, "createdAt")));
        var names = userRepository.findAllById(p.getContent().stream().map(Generation::getUserId).collect(Collectors.toSet()))
                .stream().collect(Collectors.toMap(User::getId, User::getNickname));
        return ApiResponse.ok(PageResponse.of(p, g -> new AdminGeneration(g.getId(), g.getUserId(),
                names.getOrDefault(g.getUserId(), "-"), g.getMode().name(), g.getPrompt(), g.getStatus().name(),
                g.getError(), g.getProvider(), g.getDurationMs(), g.getClientIp(), g.getCreatedAt())));
    }

    public record Limits(int freeDaily, int subscriberDaily, int globalDaily, int ipDaily, int recommendDaily,
                         int globalUsedToday, Map<String, Object> aiHealth) {}

    @GetMapping("/limits")
    @Transactional(readOnly = true)
    public ApiResponse<Limits> limits() {
        var l = props.limits();
        return ApiResponse.ok(new Limits(l.freeDaily(), l.subscriberDaily(), l.globalDaily(), l.ipDaily(),
                l.recommendDaily(), usageLimitService.globalToday(), aiClient.health()));
    }
}
