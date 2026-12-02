package com.herofactory.product;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "product_images")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ProductImage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "product_id", nullable = false)
    private Long productId;

    @Column(nullable = false)
    private String path;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    public ProductImage(Long productId, String path, int sortOrder) {
        this.productId = productId;
        this.path = path;
        this.sortOrder = sortOrder;
    }
}
