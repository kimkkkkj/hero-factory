package com.herofactory.generation;

import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

/** 오늘 사용량 행이 없으면 별도 트랜잭션으로 만든다(동시 생성 경합은 유니크 키로 흡수). */
@Component
@RequiredArgsConstructor
class UsageRowCreator {

    private final DailyUsageRepository repository;

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void ensure(DailyUsage.Scope scope, String key, LocalDate date) {
        if (repository.findByScopeTypeAndScopeKeyAndUsageDate(scope, key, date).isEmpty()) {
            try {
                repository.saveAndFlush(new DailyUsage(scope, key, date));
            } catch (DataIntegrityViolationException ignore) {
                // 다른 요청이 먼저 만들었다.
            }
        }
    }
}
