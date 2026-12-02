package com.herofactory.generation;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.Optional;

public interface DailyUsageRepository extends JpaRepository<DailyUsage, Long> {

    Optional<DailyUsage> findByScopeTypeAndScopeKeyAndUsageDate(DailyUsage.Scope scopeType, String scopeKey, LocalDate date);

    /** 상한 미만일 때만 1 올린다(동시 요청에도 안전한 조건부 UPDATE). 반환값 0이면 상한 초과. */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("update DailyUsage d set d.usedCount = d.usedCount + 1 " +
            "where d.scopeType = :type and d.scopeKey = :key and d.usageDate = :date and d.usedCount < :limit")
    int incrementIfBelow(@Param("type") DailyUsage.Scope type, @Param("key") String key,
                         @Param("date") LocalDate date, @Param("limit") int limit);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("update DailyUsage d set d.usedCount = d.usedCount - 1 " +
            "where d.scopeType = :type and d.scopeKey = :key and d.usageDate = :date and d.usedCount > 0")
    int decrement(@Param("type") DailyUsage.Scope type, @Param("key") String key, @Param("date") LocalDate date);

    @Modifying
    @Query("delete from DailyUsage d where d.usageDate < :before")
    int deleteOlderThan(@Param("before") LocalDate before);
}
