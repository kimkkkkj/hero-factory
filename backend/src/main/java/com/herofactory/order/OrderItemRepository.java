package com.herofactory.order;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;

public interface OrderItemRepository extends JpaRepository<OrderItem, Long> {
    List<OrderItem> findByOrderIdIn(Collection<Long> orderIds);

    List<OrderItem> findByOrderId(Long orderId);

    @Query("select oi from OrderItem oi, Order o where oi.orderId = o.id and o.userId = :userId " +
            "and oi.productId = :productId and o.status = com.herofactory.order.Order.Status.PAID")
    List<OrderItem> findPaid(@Param("userId") Long userId, @Param("productId") Long productId);
}
