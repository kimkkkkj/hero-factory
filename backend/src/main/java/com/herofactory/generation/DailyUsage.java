package com.herofactory.generation;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Entity
@Table(name = "daily_usage")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class DailyUsage {

    /** USER=회원 id, IP=요청 IP, GLOBAL=사이트 전체, REC=추천 호출(회원 id). */
    /** PWMAIL · PWIP: 비밀번호 찾기 메일(계정별 · IP별). scope_type 칸이 8자라 이름을 짧게 둔다 */
    public enum Scope { USER, IP, GLOBAL, REC, PWMAIL, PWIP }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(name = "scope_type", nullable = false, length = 8)
    private Scope scopeType;

    @Column(name = "scope_key", nullable = false, length = 64)
    private String scopeKey;

    @Column(name = "usage_date", nullable = false)
    private LocalDate usageDate;

    @Column(name = "used_count", nullable = false)
    private int usedCount;

    public DailyUsage(Scope scopeType, String scopeKey, LocalDate usageDate) {
        this.scopeType = scopeType;
        this.scopeKey = scopeKey;
        this.usageDate = usageDate;
    }
}
