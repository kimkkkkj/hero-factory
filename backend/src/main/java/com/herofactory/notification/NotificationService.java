package com.herofactory.notification;

import com.herofactory.common.exception.ApiException;
import com.herofactory.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository repository;
    private final UserRepository userRepository;

    public record NotificationDto(Long id, String type, String message, String link, boolean read, LocalDateTime createdAt) {
        static NotificationDto of(Notification n) {
            return new NotificationDto(n.getId(), n.getType(), n.getMessage(), n.getLink(), n.isRead(), n.getCreatedAt());
        }
    }

    public record NotificationList(List<NotificationDto> items, long unread) {}

    @Transactional
    public void notify(Long userId, String type, String message, String link) {
        // 마이페이지에서 끈 종류는 보내지 않는다
        boolean off = userRepository.findById(userId).map(u ->
                ("GENERATION_DONE".equals(type) && !u.isNotifyDone())
                        || ("GENERATION_FAILED".equals(type) && !u.isNotifyFailed())).orElse(false);
        if (off) return;
        repository.save(new Notification(userId, type, message, link));
    }

    @Transactional(readOnly = true)
    public NotificationList list(Long userId) {
        var items = repository.findByUserIdOrderByCreatedAtDesc(userId, PageRequest.of(0, 30))
                .stream().map(NotificationDto::of).toList();
        return new NotificationList(items, repository.countByUserIdAndReadFalse(userId));
    }

    @Transactional(readOnly = true)
    public long unread(Long userId) {
        return repository.countByUserIdAndReadFalse(userId);
    }

    @Transactional
    public void markRead(Long userId, Long id) {
        Notification n = repository.findById(id).filter(x -> x.getUserId().equals(userId))
                .orElseThrow(() -> ApiException.notFound("알림"));
        n.setRead(true);
    }

    @Transactional
    public void markAllRead(Long userId) {
        repository.markAllRead(userId);
    }
}
