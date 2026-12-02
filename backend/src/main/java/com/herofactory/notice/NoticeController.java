package com.herofactory.notice;

import com.herofactory.common.exception.ApiException;
import com.herofactory.common.response.ApiResponse;
import com.herofactory.common.response.PageResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;

/** 공지사항: 누구나 조회, 관리자만 작성·수정·삭제. */
@RestController
@RequiredArgsConstructor
public class NoticeController {

    private final NoticeRepository repository;

    public record NoticeDto(Long id, String title, String content, boolean pinned, int viewCount,
                            LocalDateTime createdAt, LocalDateTime updatedAt) {
        static NoticeDto of(Notice n) {
            return new NoticeDto(n.getId(), n.getTitle(), n.getContent(), n.isPinned(), n.getViewCount(),
                    n.getCreatedAt(), n.getUpdatedAt());
        }
    }

    public record NoticeRequest(@NotBlank(message = "제목을 입력해 주세요.") @Size(max = 120, message = "제목은 120자 이내로 입력해 주세요.") String title,
                                @NotBlank(message = "내용을 입력해 주세요.") @Size(max = 5000, message = "내용은 5000자 이내로 입력해 주세요.") String content,
                                boolean pinned) {}

    @GetMapping("/api/notices")
    @Transactional(readOnly = true)
    public ApiResponse<PageResponse<NoticeDto>> list(@RequestParam(defaultValue = "0") int page,
                                                     @RequestParam(defaultValue = "10") int size) {
        var p = repository.findAll(PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 50),
                Sort.by(Sort.Order.desc("pinned"), Sort.Order.desc("createdAt"), Sort.Order.desc("id"))));
        return ApiResponse.ok(PageResponse.of(p, NoticeDto::of));
    }

    @GetMapping("/api/notices/{id}")
    @Transactional
    public ApiResponse<NoticeDto> get(@PathVariable Long id) {
        Notice n = find(id);
        n.setViewCount(n.getViewCount() + 1);
        return ApiResponse.ok(NoticeDto.of(n));
    }

    @PostMapping("/api/admin/notices")
    @Transactional
    public ApiResponse<NoticeDto> create(@Valid @RequestBody NoticeRequest req) {
        return ApiResponse.ok(NoticeDto.of(repository.save(new Notice(req.title().trim(), req.content(), req.pinned()))));
    }

    @PutMapping("/api/admin/notices/{id}")
    @Transactional
    public ApiResponse<NoticeDto> update(@PathVariable Long id, @Valid @RequestBody NoticeRequest req) {
        Notice n = find(id);
        n.setTitle(req.title().trim());
        n.setContent(req.content());
        n.setPinned(req.pinned());
        n.setUpdatedAt(LocalDateTime.now());
        return ApiResponse.ok(NoticeDto.of(n));
    }

    @DeleteMapping("/api/admin/notices/{id}")
    @Transactional
    public ApiResponse<Void> delete(@PathVariable Long id) {
        repository.delete(find(id));
        return ApiResponse.ok();
    }

    private Notice find(Long id) {
        return repository.findById(id).orElseThrow(() -> ApiException.notFound("공지사항"));
    }
}
