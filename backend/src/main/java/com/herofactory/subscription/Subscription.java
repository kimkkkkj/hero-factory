package com.herofactory.subscription;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "subscriptions")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Subscription {

    public enum Plan { MONTHLY, YEARLY }

    public enum Status { ACTIVE, CANCELLED, EXPIRED }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private Plan plan;

    @Column(nullable = false)
    private int amount;

    @Column(name = "started_at", nullable = false)
    private LocalDateTime startedAt;

    @Column(name = "ends_at", nullable = false)
    private LocalDateTime endsAt;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private Status status;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    public Subscription(Long userId, Plan plan, int amount, LocalDateTime startedAt, LocalDateTime endsAt) {
        this.userId = userId;
        this.plan = plan;
        this.amount = amount;
        this.startedAt = startedAt;
        this.endsAt = endsAt;
        this.status = Status.ACTIVE;
        this.createdAt = LocalDateTime.now();
    }
}
