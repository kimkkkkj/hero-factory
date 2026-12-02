package com.herofactory.product;

import com.herofactory.auth.AuthUser;
import com.herofactory.common.exception.ApiException;
import com.herofactory.common.response.PageResponse;
import com.herofactory.common.storage.StorageService;
import com.herofactory.generation.Generation;
import com.herofactory.generation.GenerationRepository;
import com.herofactory.order.Download;
import com.herofactory.order.DownloadRepository;
import com.herofactory.order.OrderItem;
import com.herofactory.order.OrderItemRepository;
import com.herofactory.product.ProductDtos.*;
import com.herofactory.user.User;
import com.herofactory.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ProductService {

    public static final String FILES_PREFIX = "/api/files/";

    private final ProductRepository productRepository;
    private final ProductImageRepository imageRepository;
    private final ReviewRepository reviewRepository;
    private final UserRepository userRepository;
    private final GenerationRepository generationRepository;
    private final OrderItemRepository orderItemRepository;
    private final DownloadRepository downloadRepository;
    private final StorageService storage;

    // ---------- 조회 ----------

    @Transactional(readOnly = true)
    public PageResponse<ProductCard> search(String category, String q, String sort, String badge, int page, int size) {
        Product.Category cat = parseCategory(category, true);
        String query = q == null || q.isBlank() ? null : q.trim();
        String b = badge == null || badge.isBlank() ? null : badge.trim().toUpperCase();
        var pageable = PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 48), sortOf(sort));
        var result = "SALE".equals(b)
                ? productRepository.onSale(pageable)
                : productRepository.search(Product.Status.ON, cat, query, b, pageable);
        Map<Long, String> thumbs = thumbs(result.getContent());
        return PageResponse.of(result, p -> card(p, thumbs.get(p.getId())));
    }

    @Transactional(readOnly = true)
    public StoreHome home() {
        var best = list(PageRequest.of(0, 8, Sort.by(Sort.Direction.DESC, "salesCount", "viewCount")));
        var latest = list(PageRequest.of(0, 8, Sort.by(Sort.Direction.DESC, "createdAt", "id")));
        var saleProducts = productRepository.onSale(PageRequest.of(0, 8, Sort.by(Sort.Direction.DESC, "listPrice"))).getContent();
        var weekly = list(PageRequest.of(0, 8, Sort.by(Sort.Direction.DESC, "viewCount")));
        Map<Long, String> saleThumbs = thumbs(saleProducts);
        return new StoreHome(best, latest, saleProducts.stream().map(p -> card(p, saleThumbs.get(p.getId()))).toList(),
                weekly, List.of("픽셀 기사", "스프라이트 시트", "HP 바", "슬라임", "인벤토리", "타일셋", "마법 이펙트"));
    }

    private List<ProductCard> list(PageRequest pageable) {
        var content = productRepository.search(Product.Status.ON, null, null, null, pageable).getContent();
        Map<Long, String> thumbs = thumbs(content);
        return content.stream().map(p -> card(p, thumbs.get(p.getId()))).toList();
    }

    @Transactional
    public ProductDetail detail(Long id, AuthUser me) {
        Product p = productRepository.findById(id).orElseThrow(() -> ApiException.notFound("상품"));
        boolean mine = me != null && p.getSellerId().equals(me.id());
        if (p.getStatus() != Product.Status.ON && !mine && (me == null || !me.isAdmin())) {
            throw ApiException.notFound("상품");
        }
        productRepository.increaseView(id);
        List<String> images = imageRepository.findByProductIdOrderBySortOrder(id).stream()
                .map(i -> FILES_PREFIX + i.getPath()).toList();
        String seller = userRepository.findById(p.getSellerId()).map(User::getNickname).orElse("알 수 없음");
        boolean purchased = me != null && !orderItemRepository.findPaid(me.id(), id).isEmpty();
        boolean canDownload = me != null && canDownload(p, me);
        List<LicenseOption> licenses = p.licenses().stream()
                .map(l -> new LicenseOption(l.name(), l == Product.License.PERSONAL ? "개인 라이선스" : "상업 라이선스", p.priceFor(l)))
                .toList();
        return new ProductDetail(p.getId(), p.getTitle(), p.getSummary(), p.getDescription(), p.getCategory().name(),
                p.getPrice(), p.getListPrice(), p.discountRate(), p.badgeList(), images, licenses, p.getFileSize(),
                p.getVersion(), p.getReleasedAt(), p.getStatus().name(), seller, p.getGenerationId(),
                p.getViewCount() + 1, p.getSalesCount(), round1(reviewRepository.averageRating(id)),
                reviewRepository.countByProductId(id), purchased, canDownload, mine);
    }

    // ---------- 리뷰 ----------

    @Transactional(readOnly = true)
    public List<ReviewDto> reviews(Long productId) {
        var reviews = reviewRepository.findByProductIdOrderByCreatedAtDesc(productId);
        Map<Long, String> names = nicknames(reviews.stream().map(Review::getUserId).collect(Collectors.toSet()));
        return reviews.stream().map(r -> new ReviewDto(r.getId(), names.getOrDefault(r.getUserId(), "회원"),
                r.getRating(), r.getContent(), r.getCreatedAt())).toList();
    }

    @Transactional
    public ReviewDto addReview(Long productId, AuthUser me, ReviewRequest req) {
        productRepository.findById(productId).orElseThrow(() -> ApiException.notFound("상품"));
        if (orderItemRepository.findPaid(me.id(), productId).isEmpty()) {
            throw ApiException.forbidden("구매한 회원만 리뷰를 남길 수 있어요.");
        }
        if (reviewRepository.existsByProductIdAndUserId(productId, me.id())) {
            throw ApiException.conflict("이미 리뷰를 남긴 상품이에요.");
        }
        Review r = reviewRepository.save(new Review(productId, me.id(), req.rating(), req.content().trim()));
        String name = userRepository.findById(me.id()).map(User::getNickname).orElse("회원");
        return new ReviewDto(r.getId(), name, r.getRating(), r.getContent(), r.getCreatedAt());
    }

    // ---------- 판매 등록 ----------

    @Transactional
    public ProductDetail register(AuthUser me, SellRequest req) {
        Generation g = generationRepository.findById(req.generationId())
                .filter(x -> x.getUserId().equals(me.id()))
                .orElseThrow(() -> ApiException.notFound("생성 결과"));
        if (g.getStatus() != Generation.Status.SUCCEEDED || g.getResultPath() == null) {
            throw ApiException.badRequest("완성된 결과만 상점에 등록할 수 있어요.");
        }
        if (productRepository.existsByGenerationId(g.getId())) {
            throw ApiException.conflict("이미 상점에 등록한 결과예요.");
        }
        Product.Category cat = parseCategory(req.category(), false);
        List<String> licenses = req.licenses().stream().map(String::toUpperCase).distinct().toList();
        for (String l : licenses) {
            try {
                Product.License.valueOf(l);
            } catch (IllegalArgumentException e) {
                throw ApiException.badRequest("라이선스 값이 올바르지 않습니다.");
            }
        }
        byte[] bytes = storage.read(g.getResultPath());
        String path = storage.save("products", "png", bytes);

        Product p = new Product(me.id(), req.title().trim(), cat, req.price(), req.price(), Product.Status.PENDING);
        p.setGenerationId(g.getId());
        p.setSummary(req.summary() == null ? null : req.summary().trim());
        p.setDescription(req.description() == null || req.description().isBlank()
                ? "프롬프트: " + g.getPrompt() : req.description().trim());
        p.setLicenseOptions(String.join(",", licenses));
        p.setFileSize(humanSize(bytes.length));
        p.setVersion("1.0.0");
        p.setReleasedAt(LocalDate.now());
        p.setBadges("NEW");
        p.setFilePath(path);
        productRepository.save(p);
        imageRepository.save(new ProductImage(p.getId(), path, 0));
        return detail(p.getId(), me);
    }

    @Transactional(readOnly = true)
    public List<MySale> mySales(AuthUser me) {
        var products = productRepository.findBySellerIdOrderByCreatedAtDesc(me.id());
        Map<Long, String> thumbs = thumbs(products);
        return products.stream().map(p -> new MySale(p.getId(), p.getTitle(), p.getCategory().name(), p.getPrice(),
                p.getStatus().name(), p.getSalesCount(), p.getViewCount(), thumbs.get(p.getId()), p.getCreatedAt())).toList();
    }

    // ---------- 다운로드 ----------

    public record FileDownload(byte[] bytes, String filename) {}

    @Transactional
    public FileDownload download(Long productId, AuthUser me) {
        Product p = productRepository.findById(productId).orElseThrow(() -> ApiException.notFound("상품"));
        if (!canDownload(p, me)) {
            throw ApiException.forbidden("구매하거나 구독한 회원만 내려받을 수 있어요.");
        }
        if (p.getFilePath() == null || !storage.exists(p.getFilePath())) throw ApiException.notFound("상품 파일");
        Long orderItemId = orderItemRepository.findPaid(me.id(), productId).stream().findFirst().map(OrderItem::getId).orElse(null);
        downloadRepository.save(new Download(me.id(), productId, orderItemId));
        String ext = p.getFilePath().substring(p.getFilePath().lastIndexOf('.') + 1);
        return new FileDownload(storage.read(p.getFilePath()), "herofactory-product-%d.%s".formatted(p.getId(), ext));
    }

    boolean canDownload(Product p, AuthUser me) {
        if (me.isAdmin() || p.getSellerId().equals(me.id())) return true;
        if (!orderItemRepository.findPaid(me.id(), p.getId()).isEmpty()) return true;
        // 구독 회원은 구독 기간 동안 판매 중인 리소스를 자유롭게 내려받을 수 있다.
        return p.getStatus() == Product.Status.ON
                && userRepository.findById(me.id()).map(User::isSubscriber).orElse(false);
    }

    // ---------- 공통 ----------

    public Map<Long, String> thumbs(Collection<Product> products) {
        if (products.isEmpty()) return Map.of();
        Map<Long, String> map = new HashMap<>();
        imageRepository.findByProductIdInOrderBySortOrder(products.stream().map(Product::getId).toList())
                .forEach(i -> map.putIfAbsent(i.getProductId(), FILES_PREFIX + i.getPath() + "?thumb=1"));
        return map;
    }

    public ProductCard card(Product p, String thumb) {
        return new ProductCard(p.getId(), p.getTitle(), p.getSummary(), p.getCategory().name(), p.getPrice(),
                p.getListPrice(), p.discountRate(), p.badgeList(), thumb, p.getStatus().name(), p.getViewCount(),
                p.getSalesCount(), p.getCreatedAt());
    }

    private Map<Long, String> nicknames(Set<Long> ids) {
        return userRepository.findAllById(ids).stream().collect(Collectors.toMap(User::getId, User::getNickname));
    }

    static Product.Category parseCategory(String c, boolean nullable) {
        if (c == null || c.isBlank() || "ALL".equalsIgnoreCase(c)) {
            if (nullable) return null;
            throw ApiException.badRequest("카테고리를 선택해 주세요.");
        }
        try {
            return Product.Category.valueOf(c.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw ApiException.badRequest("지원하지 않는 카테고리입니다.");
        }
    }

    private static Sort sortOf(String sort) {
        return switch (sort == null ? "popular" : sort) {
            case "latest" -> Sort.by(Sort.Direction.DESC, "createdAt", "id");
            case "price_asc" -> Sort.by(Sort.Direction.ASC, "price", "id");
            case "price_desc" -> Sort.by(Sort.Direction.DESC, "price", "id");
            default -> Sort.by(Sort.Direction.DESC, "salesCount", "viewCount", "id");
        };
    }

    static String humanSize(long bytes) {
        if (bytes < 1024) return bytes + "B";
        if (bytes < 1024 * 1024) return "%.1fKB".formatted(bytes / 1024.0);
        return "%.1fMB".formatted(bytes / 1024.0 / 1024.0);
    }

    private static double round1(double v) {
        return Math.round(v * 10) / 10.0;
    }
}
