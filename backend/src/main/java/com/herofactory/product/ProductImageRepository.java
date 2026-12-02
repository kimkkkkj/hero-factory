package com.herofactory.product;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;

public interface ProductImageRepository extends JpaRepository<ProductImage, Long> {
    List<ProductImage> findByProductIdOrderBySortOrder(Long productId);

    List<ProductImage> findByProductIdInOrderBySortOrder(Collection<Long> productIds);
}
