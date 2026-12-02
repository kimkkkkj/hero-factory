package com.herofactory.order;

import org.springframework.data.jpa.repository.JpaRepository;

public interface DownloadRepository extends JpaRepository<Download, Long> {
    long countByUserIdAndProductId(Long userId, Long productId);
}
