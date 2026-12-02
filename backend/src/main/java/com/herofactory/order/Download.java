package com.herofactory.order;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "downloads")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Download {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "product_id", nullable = false)
    private Long productId;

    @Column(name = "order_item_id")
    private Long orderItemId;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    public Download(Long userId, Long productId, Long orderItemId) {
        this.userId = userId;
        this.productId = productId;
        this.orderItemId = orderItemId;
        this.createdAt = LocalDateTime.now();
    }
}
