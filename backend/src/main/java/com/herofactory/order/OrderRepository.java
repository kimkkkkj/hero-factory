package com.herofactory.order;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface OrderRepository extends JpaRepository<Order, Long> {
    List<Order> findByUserIdOrderByCreatedAtDesc(Long userId);

    long countByStatus(Order.Status status);

    long countByStatusAndPaidAtGreaterThanEqual(Order.Status status, LocalDateTime from);

    @Query("select coalesce(sum(o.totalAmount), 0) from Order o where o.status = com.herofactory.order.Order.Status.PAID and o.paidAt >= :from")
    long revenueSince(@Param("from") LocalDateTime from);
}
