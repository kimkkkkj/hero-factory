package com.herofactory.cart;

import com.herofactory.auth.AuthUser;
import com.herofactory.common.exception.ApiException;
import com.herofactory.common.response.ApiResponse;
import com.herofactory.product.Product;
import com.herofactory.product.ProductRepository;
import com.herofactory.product.ProductService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/cart")
@RequiredArgsConstructor
public class CartController {

    private final CartItemRepository cartRepository;
    private final ProductRepository productRepository;
    private final ProductService productService;

    public record AddRequest(@NotNull(message = "상품을 선택해 주세요.") Long productId,
                             @NotBlank(message = "옵션을 선택해 주세요.") String license,
                             @Min(value = 1, message = "수량은 1개 이상이어야 합니다.") @Max(value = 10, message = "수량은 10개까지 담을 수 있습니다.") int quantity) {}

    public record QuantityRequest(@Min(1) @Max(10) int quantity) {}

    public record CartLine(Long id, Long productId, String title, String category, String license, String licenseLabel,
                           int unitPrice, int quantity, int lineTotal, String thumbUrl, boolean available) {}

    public record CartView(List<CartLine> items, int totalAmount, int count) {}

    @GetMapping
    @Transactional(readOnly = true)
    public ApiResponse<CartView> list(@AuthenticationPrincipal AuthUser me) {
        return ApiResponse.ok(view(me.id()));
    }

    @GetMapping("/count")
    public ApiResponse<Map<String, Long>> count(@AuthenticationPrincipal AuthUser me) {
        return ApiResponse.ok(Map.of("count", cartRepository.countByUserId(me.id())));
    }

    @PostMapping
    @Transactional
    public ApiResponse<CartView> add(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody AddRequest req) {
        Product p = productRepository.findById(req.productId())
                .filter(x -> x.getStatus() == Product.Status.ON)
                .orElseThrow(() -> ApiException.notFound("상품"));
        String license = validLicense(p, req.license());
        cartRepository.findByUserIdAndProductIdAndLicense(me.id(), p.getId(), license)
                .ifPresentOrElse(c -> c.setQuantity(Math.min(10, c.getQuantity() + req.quantity())),
                        () -> cartRepository.save(new CartItem(me.id(), p.getId(), license, req.quantity())));
        return ApiResponse.ok(view(me.id()));
    }

    @PatchMapping("/{id}")
    @Transactional
    public ApiResponse<CartView> update(@AuthenticationPrincipal AuthUser me, @PathVariable Long id,
                                        @Valid @RequestBody QuantityRequest req) {
        CartItem c = owned(me, id);
        c.setQuantity(req.quantity());
        return ApiResponse.ok(view(me.id()));
    }

    @DeleteMapping("/{id}")
    @Transactional
    public ApiResponse<CartView> remove(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) {
        cartRepository.delete(owned(me, id));
        return ApiResponse.ok(view(me.id()));
    }

    private CartItem owned(AuthUser me, Long id) {
        return cartRepository.findById(id).filter(c -> c.getUserId().equals(me.id()))
                .orElseThrow(() -> ApiException.notFound("장바구니 상품"));
    }

    public static String validLicense(Product p, String license) {
        String l = license == null ? "" : license.trim().toUpperCase();
        boolean ok = p.licenses().stream().anyMatch(x -> x.name().equals(l));
        if (!ok) throw ApiException.badRequest("[필수] 옵션을 선택해 주세요.");
        return l;
    }

    private CartView view(Long userId) {
        List<CartItem> items = cartRepository.findByUserIdOrderByCreatedAtDesc(userId);
        Map<Long, Product> products = productRepository.findAllById(items.stream().map(CartItem::getProductId).toList())
                .stream().collect(Collectors.toMap(Product::getId, Function.identity()));
        Map<Long, String> thumbs = productService.thumbs(products.values());
        List<CartLine> lines = items.stream().filter(c -> products.containsKey(c.getProductId())).map(c -> {
            Product p = products.get(c.getProductId());
            Product.License l = Product.License.valueOf(c.getLicense());
            int unit = p.priceFor(l);
            return new CartLine(c.getId(), p.getId(), p.getTitle(), p.getCategory().name(), c.getLicense(),
                    l == Product.License.PERSONAL ? "개인 라이선스" : "상업 라이선스", unit, c.getQuantity(),
                    unit * c.getQuantity(), thumbs.get(p.getId()), p.getStatus() == Product.Status.ON);
        }).toList();
        int total = lines.stream().filter(CartLine::available).mapToInt(CartLine::lineTotal).sum();
        return new CartView(lines, total, lines.size());
    }
}
