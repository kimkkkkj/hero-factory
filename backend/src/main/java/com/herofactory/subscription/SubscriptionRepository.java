package com.herofactory.subscription;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface SubscriptionRepository extends JpaRepository<Subscription, Long> {
    Optional<Subscription> findFirstByUserIdAndStatusInOrderByEndsAtDesc(Long userId, Collection<Subscription.Status> statuses);

    List<Subscription> findByUserIdOrderByCreatedAtDesc(Long userId);

    List<Subscription> findByStatusInAndEndsAtBefore(Collection<Subscription.Status> statuses, LocalDateTime time);

    long countByStatus(Subscription.Status status);
}
