package com.herofactory.order;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "order_items")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class OrderItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "order_id", nullable = false)
    private Long orderId;

    @Column(name = "product_id", nullable = false)
    private Long productId;

    @Column(nullable = false, length = 100)
    private String title;

    @Column(nullable = false, length = 16)
    private String license;

    @Column(name = "unit_price", nullable = false)
    private int unitPrice;

    @Column(nullable = false)
    private int quantity;

    public OrderItem(Long orderId, Long productId, String title, String license, int unitPrice, int quantity) {
        this.orderId = orderId;
        this.productId = productId;
        this.title = title;
        this.license = license;
        this.unitPrice = unitPrice;
        this.quantity = quantity;
    }
}
