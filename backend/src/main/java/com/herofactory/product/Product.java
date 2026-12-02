package com.herofactory.product;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;

@Entity
@Table(name = "products")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Product {

    public enum Category { CHARACTER, ANIMATION, UI, SPRITE, OBJECT }

    public enum Status { PENDING, ON, HIDDEN }

    public enum License { PERSONAL, COMMERCIAL }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "seller_id", nullable = false)
    private Long sellerId;

    @Column(name = "generation_id")
    private Long generationId;

    @Column(nullable = false, length = 100)
    private String title;

    @Column(length = 200)
    private String summary;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private Category category;

    @Column(nullable = false)
    private int price;

    @Column(name = "list_price", nullable = false)
    private int listPrice;

    @Column(name = "license_options", nullable = false, length = 100)
    private String licenseOptions;

    @Column(name = "file_size", length = 20)
    private String fileSize;

    @Column(length = 20)
    private String version;

    @Column(name = "released_at")
    private LocalDate releasedAt;

    @Column(length = 60)
    private String badges;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private Status status;

    @Column(name = "file_path")
    private String filePath;

    @Column(name = "view_count", nullable = false)
    private int viewCount;

    @Column(name = "sales_count", nullable = false)
    private int salesCount;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    public Product(Long sellerId, String title, Category category, int price, int listPrice, Status status) {
        this.sellerId = sellerId;
        this.title = title;
        this.category = category;
        this.price = price;
        this.listPrice = listPrice;
        this.status = status;
        this.licenseOptions = "PERSONAL,COMMERCIAL";
        this.createdAt = LocalDateTime.now();
    }

    public List<License> licenses() {
        return Arrays.stream(licenseOptions.split(",")).map(String::trim).filter(s -> !s.isEmpty())
                .map(License::valueOf).toList();
    }

    public List<String> badgeList() {
        if (badges == null || badges.isBlank()) return List.of();
        return Arrays.stream(badges.split(",")).map(String::trim).filter(s -> !s.isEmpty()).toList();
    }

    /** 상업 라이선스는 개인 라이선스의 2배 가격. */
    public int priceFor(License license) {
        return license == License.COMMERCIAL ? price * 2 : price;
    }

    public int discountRate() {
        if (listPrice <= 0 || listPrice <= price) return 0;
        return (int) Math.round((listPrice - price) * 100.0 / listPrice);
    }
}
