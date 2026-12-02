package com.herofactory.product;

import jakarta.validation.constraints.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public final class ProductDtos {
    private ProductDtos() {}

    public record ProductCard(Long id, String title, String summary, String category, int price, int listPrice,
                              int discountRate, List<String> badges, String thumbUrl, String status,
                              int viewCount, int salesCount, LocalDateTime createdAt) {}

    public record LicenseOption(String key, String label, int price) {}

    public record ProductDetail(Long id, String title, String summary, String description, String category,
                                int price, int listPrice, int discountRate, List<String> badges,
                                List<String> images, List<LicenseOption> licenses, String fileSize, String version,
                                LocalDate releasedAt, String status, String sellerNickname, Long generationId,
                                int viewCount, int salesCount, double rating, long reviewCount,
                                boolean purchased, boolean canDownload, boolean mine) {}

    public record ReviewDto(Long id, String nickname, int rating, String content, LocalDateTime createdAt) {}

    public record ReviewRequest(
            @Min(value = 1, message = "별점은 1~5점으로 선택해 주세요.") @Max(value = 5, message = "별점은 1~5점으로 선택해 주세요.") int rating,
            @NotBlank(message = "리뷰 내용을 입력해 주세요.") @Size(max = 500, message = "리뷰는 500자 이내로 입력해 주세요.") String content) {}

    public record SellRequest(
            @NotNull(message = "등록할 생성 결과를 선택해 주세요.") Long generationId,
            @NotBlank(message = "상품명을 입력해 주세요.") @Size(max = 60, message = "상품명은 60자 이내로 입력해 주세요.") String title,
            @Size(max = 120, message = "한 줄 소개는 120자 이내로 입력해 주세요.") String summary,
            @Size(max = 3000, message = "상세 설명은 3000자 이내로 입력해 주세요.") String description,
            @NotBlank(message = "카테고리를 선택해 주세요.") String category,
            @Min(value = 0, message = "가격은 0원 이상이어야 합니다.") @Max(value = 1000000, message = "가격은 100만 원 이하로 입력해 주세요.") int price,
            @NotEmpty(message = "라이선스를 하나 이상 선택해 주세요.") List<String> licenses) {}

    public record MySale(Long id, String title, String category, int price, String status, int salesCount,
                         int viewCount, String thumbUrl, LocalDateTime createdAt) {}

    public record StoreHome(List<ProductCard> best, List<ProductCard> latest, List<ProductCard> sale,
                            List<ProductCard> weekly, List<String> popularKeywords) {}
}
