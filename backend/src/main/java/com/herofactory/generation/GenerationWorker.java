package com.herofactory.generation;

import com.herofactory.ai.AiClient;
import com.herofactory.ai.AiClientException;
import com.herofactory.common.storage.ImageUtil;
import com.herofactory.common.storage.StorageService;
import com.herofactory.notification.NotificationService;
import com.herofactory.user.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.core.task.TaskRejectedException;
import org.springframework.core.task.TaskExecutor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Duration;
import java.time.LocalDateTime;

/**
 * 생성 요청을 백그라운드에서 처리한다. POST는 즉시 id를 돌려주고, 프론트는 상태를 폴링한다.
 * 완료/실패 시 알림(벨)을 쌓고, 실패하면 차감한 생성 횟수를 돌려준다.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class GenerationWorker {

    private final GenerationRepository repository;
    private final UserRepository userRepository;
    private final AiClient aiClient;
    private final StorageService storage;
    private final UsageLimitService usageLimitService;
    private final NotificationService notificationService;
    private final GenerationService generationService;
    private final TransactionTemplate tx;
    @Qualifier("generationExecutor")
    private final TaskExecutor generationExecutor;

    public void submit(Long generationId) {
        try {
            generationExecutor.execute(() -> process(generationId));
        } catch (TaskRejectedException e) {
            log.warn("Generation queue full, rejecting {}", generationId);
            finishFailed(generationId, "지금 요청이 많아 처리하지 못했어요. 잠시 후 다시 시도해 주세요.", 0);
        }
    }

    public void process(Long id) {
        Generation g = tx.execute(s -> {
            Generation x = repository.findById(id).orElse(null);
            if (x == null || x.getStatus() != Generation.Status.QUEUED) return null;
            x.setStatus(Generation.Status.RUNNING);
            return x;
        });
        if (g == null) return;

        long started = System.nanoTime();
        try {
            byte[] sketch = g.getSketchPath() != null ? storage.read(g.getSketchPath()) : null;
            var req = new AiClient.GenerateRequest(g.getMode().name().toLowerCase(), g.getPrompt(), g.getStyle(),
                    g.getStyleLevel(), g.getSeed() == null ? 0 : g.getSeed(), sketch,
                    generationService.parseOptions(g.getOptions()));
            AiClient.GenerateResult result = aiClient.generate(req);
            if (ImageUtil.detectFormat(result.png()) == null) {
                throw new AiClientException("AI_BAD_IMAGE", "AI가 올바르지 않은 이미지를 돌려줬어요. 다시 시도해 주세요.");
            }
            byte[] png = ImageUtil.toPng(result.png());
            String resultPath = storage.save("results", "png", png);
            ImageUtil.Encoded thumb = ImageUtil.thumbnail(png, 360);
            String thumbPath = storage.save("thumbs", thumb.ext(), thumb.bytes());
            int ms = elapsed(started);
            String provider = result.model() == null ? result.provider() : result.provider() + ":" + result.model();
            tx.executeWithoutResult(s -> repository.findById(id).ifPresent(x -> {
                x.setStatus(Generation.Status.SUCCEEDED);
                x.setResultPath(resultPath);
                x.setThumbPath(thumbPath);
                x.setProvider(provider.length() > 40 ? provider.substring(0, 40) : provider);
                x.setDurationMs(ms);
                x.setCompletedAt(LocalDateTime.now());
                notificationService.notify(x.getUserId(), "GENERATION_DONE",
                        subject(x) + " 완성됐어요",
                        "/create?open=" + x.getId());
            }));
        } catch (AiClientException e) {
            finishFailed(id, e.getMessage(), elapsed(started));
        } catch (Exception e) {
            log.error("Generation {} failed", id, e);
            finishFailed(id, "이미지를 만드는 중 문제가 생겼어요. 잠시 후 다시 시도해 주세요.", elapsed(started));
        }
    }

    void finishFailed(Long id, String message, int ms) {
        tx.executeWithoutResult(s -> repository.findById(id).ifPresent(x -> {
            x.fail(message.length() > 500 ? message.substring(0, 500) : message);
            x.setDurationMs(ms);
            userRepository.findById(x.getUserId()).ifPresent(u ->
                    usageLimitService.refund(u, x.getClientIp(), x.getCreatedAt().atZone(java.time.ZoneId.systemDefault())
                            .withZoneSameInstant(UsageLimitService.ZONE).toLocalDate()));
            notificationService.notify(x.getUserId(), "GENERATION_FAILED",
                    subject(x) + " 만들지 못했어요 · 횟수는 그대로예요",
                    "/create?open=" + x.getId());
        }));
    }

    private static int elapsed(long started) {
        return (int) Duration.ofNanos(System.nanoTime() - started).toMillis();
    }

    /** 알림 주어: 프롬프트가 있으면 ‘앞부분…’, 없으면 '스케치로 그린 캐릭터' 처럼 무엇을 만들었는지로. */
    static String subject(Generation g) {
        String p = g.getPrompt() == null ? "" : g.getPrompt().strip();
        if (p.isEmpty()) return "스케치로 그린 " + modeNoun(g.getMode());
        return "‘" + (p.length() > 22 ? p.substring(0, 22).strip() + "…" : p) + "’";
    }

    static String modeNoun(Generation.Mode m) {
        return switch (m) {
            case OBJECT -> "캐릭터";
            case SPRITE -> "스프라이트 시트";
            case UI -> "UI 키트";
            case ANIMATION -> "애니메이션";
        };
    }

    static String modeLabel(Generation.Mode m) {
        return switch (m) {
            case OBJECT -> "캐릭터·오브젝트";
            case SPRITE -> "스프라이트 시트";
            case UI -> "UI/UX";
            case ANIMATION -> "애니메이션";
        };
    }
}
