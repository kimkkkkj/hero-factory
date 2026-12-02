package com.herofactory.cart;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface CartItemRepository extends JpaRepository<CartItem, Long> {
    List<CartItem> findByUserIdOrderByCreatedAtDesc(Long userId);

    Optional<CartItem> findByUserIdAndProductIdAndLicense(Long userId, Long productId, String license);

    long countByUserId(Long userId);

    void deleteByUserIdAndProductIdIn(Long userId, Collection<Long> productIds);
}
