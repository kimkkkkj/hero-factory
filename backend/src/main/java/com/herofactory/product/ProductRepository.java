package com.herofactory.product;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ProductRepository extends JpaRepository<Product, Long> {

    @Query("select p from Product p where p.status = :status " +
            "and (:category is null or p.category = :category) " +
            "and (:q is null or lower(p.title) like lower(concat('%', :q, '%')) or lower(p.summary) like lower(concat('%', :q, '%'))) " +
            "and (:badge is null or p.badges like concat('%', :badge, '%'))")
    Page<Product> search(@Param("status") Product.Status status, @Param("category") Product.Category category,
                         @Param("q") String q, @Param("badge") String badge, Pageable pageable);

    @Query("select p from Product p where p.status = com.herofactory.product.Product.Status.ON and p.listPrice > p.price")
    Page<Product> onSale(Pageable pageable);

    @Query("select p from Product p where (:status is null or p.status = :status)")
    Page<Product> adminSearch(@Param("status") Product.Status status, Pageable pageable);

    List<Product> findBySellerIdOrderByCreatedAtDesc(Long sellerId);

    boolean existsByGenerationId(Long generationId);

    long countByStatus(Product.Status status);

    @Modifying
    @Query("update Product p set p.generationId = null where p.generationId = :generationId")
    int detachGeneration(@Param("generationId") Long generationId);

    @Modifying
    @Query("update Product p set p.viewCount = p.viewCount + 1 where p.id = :id")
    int increaseView(@Param("id") Long id);
}
