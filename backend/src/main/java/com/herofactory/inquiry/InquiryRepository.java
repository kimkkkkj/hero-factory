package com.herofactory.inquiry;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface InquiryRepository extends JpaRepository<Inquiry, Long> {
    List<Inquiry> findByUserIdOrderByCreatedAtDesc(Long userId);

    List<Inquiry> findByProductIdOrderByCreatedAtDesc(Long productId);

    @Query("select i from Inquiry i where (:status is null or i.status = :status)")
    Page<Inquiry> search(@Param("status") Inquiry.Status status, Pageable pageable);

    long countByStatus(Inquiry.Status status);
}
