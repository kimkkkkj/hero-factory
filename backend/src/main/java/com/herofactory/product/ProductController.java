package com.herofactory.product;

import com.herofactory.auth.AuthUser;
import com.herofactory.common.response.ApiResponse;
import com.herofactory.common.response.PageResponse;
import com.herofactory.product.ProductDtos.*;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.util.List;

@RestController
@RequiredArgsConstructor
public class ProductController {

    private final ProductService service;

    @GetMapping("/api/store/home")
    public ApiResponse<StoreHome> home() {
        return ApiResponse.ok(service.home());
    }

    @GetMapping("/api/products")
    public ApiResponse<PageResponse<ProductCard>> list(@RequestParam(required = false) String category,
                                                       @RequestParam(required = false) String q,
                                                       @RequestParam(required = false) String sort,
                                                       @RequestParam(required = false) String badge,
                                                       @RequestParam(defaultValue = "0") int page,
                                                       @RequestParam(defaultValue = "12") int size) {
        return ApiResponse.ok(service.search(category, q, sort, badge, page, size));
    }

    @GetMapping("/api/products/{id:\\d+}")
    public ApiResponse<ProductDetail> detail(@PathVariable Long id, @AuthenticationPrincipal AuthUser me) {
        return ApiResponse.ok(service.detail(id, me));
    }

    @GetMapping("/api/products/{id:\\d+}/reviews")
    public ApiResponse<List<ReviewDto>> reviews(@PathVariable Long id) {
        return ApiResponse.ok(service.reviews(id));
    }

    @PostMapping("/api/products/{id:\\d+}/reviews")
    public ApiResponse<ReviewDto> addReview(@PathVariable Long id, @AuthenticationPrincipal AuthUser me,
                                            @Valid @RequestBody ReviewRequest req) {
        return ApiResponse.ok(service.addReview(id, me, req));
    }

    /** 내 작업함 결과를 상점에 판매 등록(관리자 승인 후 노출). */
    @PostMapping("/api/products")
    public ApiResponse<ProductDetail> register(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody SellRequest req) {
        return ApiResponse.ok(service.register(me, req));
    }

    @GetMapping("/api/me/sales")
    public ApiResponse<List<MySale>> mySales(@AuthenticationPrincipal AuthUser me) {
        return ApiResponse.ok(service.mySales(me));
    }

    @GetMapping("/api/me/products/{id:\\d+}/download")
    public ResponseEntity<byte[]> download(@PathVariable Long id, @AuthenticationPrincipal AuthUser me) {
        var f = service.download(id, me);
        HttpHeaders h = new HttpHeaders();
        h.setContentType(MediaType.IMAGE_PNG);
        h.setContentDisposition(ContentDisposition.attachment().filename(f.filename(), StandardCharsets.UTF_8).build());
        return ResponseEntity.ok().headers(h).body(f.bytes());
    }
}
