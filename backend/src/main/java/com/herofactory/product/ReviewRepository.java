package com.herofactory.product;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ReviewRepository extends JpaRepository<Review, Long> {
    List<Review> findByProductIdOrderByCreatedAtDesc(Long productId);

    boolean existsByProductIdAndUserId(Long productId, Long userId);

    @Query("select coalesce(avg(r.rating), 0) from Review r where r.productId = :productId")
    double averageRating(@Param("productId") Long productId);

    long countByProductId(Long productId);
}
