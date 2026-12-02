package com.herofactory.generation;

import com.herofactory.common.config.AppProperties;
import com.herofactory.common.storage.StorageService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.attribute.FileTime;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.stream.Stream;

/**
 * 저장 비용 관리:
 * - 서버 재시작으로 멈춘 QUEUED/RUNNING 작업을 FAILED로 정리
 * - 오래된 실패 기록과 그 스케치 파일 삭제
 * - tmp/ 아래 임시 파일 삭제, 지난 사용량 카운터 삭제
 * (이 서비스는 비회원 생성을 허용하지 않으므로 비회원 데이터는 생기지 않는다.)
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class CleanupScheduler {

    private final GenerationRepository repository;
    private final DailyUsageRepository usageRepository;
    private final StorageService storage;
    private final AppProperties props;

    @EventListener(ApplicationReadyEvent.class)
    @Transactional
    public void recoverStuck() {
        List<Generation> stuck = repository.findByStatusIn(List.of(Generation.Status.QUEUED, Generation.Status.RUNNING));
        stuck.forEach(g -> g.fail("서버가 재시작되어 작업이 중단되었어요. 다시 시도해 주세요."));
        if (!stuck.isEmpty()) log.info("Marked {} interrupted generations as FAILED", stuck.size());
    }

    @Scheduled(cron = "0 30 4 * * *", zone = "Asia/Seoul")
    @Transactional
    public void nightly() {
        LocalDateTime before = LocalDateTime.now().minusDays(props.storage().failedRetentionDays());
        List<Generation> old = repository.findByStatusAndCreatedAtBefore(Generation.Status.FAILED, before);
        old.forEach(g -> storage.delete(g.getSketchPath()));
        repository.deleteAll(old);
        int usage = usageRepository.deleteOlderThan(UsageLimitService.today().minusDays(31));
        int tmp = cleanTmp();
        log.info("Cleanup: failed={}, usageRows={}, tmpFiles={}", old.size(), usage, tmp);
    }

    int cleanTmp() {
        Path tmp = storage.root().resolve("tmp");
        if (!Files.isDirectory(tmp)) return 0;
        Instant limit = Instant.now().minus(props.storage().tempRetentionHours(), ChronoUnit.HOURS);
        int[] count = {0};
        try (Stream<Path> files = Files.walk(tmp)) {
            files.filter(Files::isRegularFile).forEach(p -> {
                try {
                    FileTime t = Files.getLastModifiedTime(p);
                    if (t.toInstant().isBefore(limit)) {
                        Files.deleteIfExists(p);
                        count[0]++;
                    }
                } catch (IOException ignore) {
                    // 다음 주기에 다시 시도
                }
            });
        } catch (IOException e) {
            log.warn("tmp cleanup failed", e);
        }
        return count[0];
    }
}
