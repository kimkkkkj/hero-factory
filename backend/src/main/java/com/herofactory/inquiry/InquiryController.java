package com.herofactory.inquiry;

import com.herofactory.auth.AuthUser;
import com.herofactory.common.exception.ApiException;
import com.herofactory.common.response.ApiResponse;
import com.herofactory.common.response.PageResponse;
import com.herofactory.notification.NotificationService;
import com.herofactory.product.ProductRepository;
import com.herofactory.user.User;
import com.herofactory.user.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/** 1:1 고객문의(상품 문의 포함). 회원은 자기 문의만, 관리자는 전체를 보고 답변한다. */
@RestController
@RequiredArgsConstructor
public class InquiryController {

    private final InquiryRepository repository;
    private final UserRepository userRepository;
    private final ProductRepository productRepository;
    private final NotificationService notificationService;

    public record InquiryDto(Long id, Long productId, String title, String content, String status, String answer,
                             LocalDateTime answeredAt, LocalDateTime createdAt, String nickname) {}

    public record InquiryRequest(Long productId,
                                 @NotBlank(message = "제목을 입력해 주세요.") @Size(max = 120, message = "제목은 120자 이내로 입력해 주세요.") String title,
                                 @NotBlank(message = "문의 내용을 입력해 주세요.") @Size(max = 3000, message = "내용은 3000자 이내로 입력해 주세요.") String content) {}

    public record AnswerRequest(@NotBlank(message = "답변을 입력해 주세요.") @Size(max = 3000) String answer) {}

    @GetMapping("/api/inquiries")
    @Transactional(readOnly = true)
    public ApiResponse<List<InquiryDto>> mine(@AuthenticationPrincipal AuthUser me) {
        return ApiResponse.ok(toDtos(repository.findByUserIdOrderByCreatedAtDesc(me.id())));
    }

    /** 상품 상세의 "문의" 탭: 제목·답변 여부만 공개, 내용은 작성자 본인과 관리자만. */
    @GetMapping("/api/products/{productId:\\d+}/inquiries")
    @Transactional(readOnly = true)
    public ApiResponse<List<InquiryDto>> forProduct(@PathVariable Long productId, @AuthenticationPrincipal AuthUser me) {
        var list = toDtos(repository.findByProductIdOrderByCreatedAtDesc(productId));
        var owners = repository.findByProductIdOrderByCreatedAtDesc(productId).stream()
                .collect(Collectors.toMap(Inquiry::getId, Inquiry::getUserId));
        return ApiResponse.ok(list.stream().map(d -> {
            boolean visible = me != null && (me.isAdmin() || owners.get(d.id()).equals(me.id()));
            return visible ? d : new InquiryDto(d.id(), d.productId(), d.title(), "비밀글입니다.", d.status(),
                    d.answer() == null ? null : "비밀글 답변입니다.", d.answeredAt(), d.createdAt(), mask(d.nickname()));
        }).toList());
    }

    @PostMapping("/api/inquiries")
    @Transactional
    public ApiResponse<InquiryDto> create(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody InquiryRequest req) {
        if (req.productId() != null && !productRepository.existsById(req.productId())) {
            throw ApiException.notFound("상품");
        }
        Inquiry i = repository.save(new Inquiry(me.id(), req.productId(), req.title().trim(), req.content()));
        return ApiResponse.ok(toDtos(List.of(i)).get(0));
    }

    @GetMapping("/api/inquiries/{id}")
    @Transactional(readOnly = true)
    public ApiResponse<InquiryDto> get(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) {
        Inquiry i = repository.findById(id).filter(x -> me.isAdmin() || x.getUserId().equals(me.id()))
                .orElseThrow(() -> ApiException.notFound("문의"));
        return ApiResponse.ok(toDtos(List.of(i)).get(0));
    }

    @DeleteMapping("/api/inquiries/{id}")
    @Transactional
    public ApiResponse<Void> delete(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) {
        Inquiry i = repository.findById(id).filter(x -> x.getUserId().equals(me.id()))
                .orElseThrow(() -> ApiException.notFound("문의"));
        if (i.getStatus() == Inquiry.Status.ANSWERED) throw ApiException.conflict("답변이 달린 문의는 삭제할 수 없어요.");
        repository.delete(i);
        return ApiResponse.ok();
    }

    @GetMapping("/api/admin/inquiries")
    @Transactional(readOnly = true)
    public ApiResponse<PageResponse<InquiryDto>> adminList(@RequestParam(required = false) String status,
                                                           @RequestParam(defaultValue = "0") int page) {
        Inquiry.Status s = status == null || status.isBlank() ? null : Inquiry.Status.valueOf(status.toUpperCase());
        var p = repository.search(s, PageRequest.of(Math.max(0, page), 20, Sort.by(Sort.Direction.DESC, "createdAt")));
        Map<Long, String> names = names(p.getContent());
        return ApiResponse.ok(PageResponse.of(p, i -> dto(i, names)));
    }

    @PostMapping("/api/admin/inquiries/{id}/answer")
    @Transactional
    public ApiResponse<InquiryDto> answer(@PathVariable Long id, @Valid @RequestBody AnswerRequest req) {
        Inquiry i = repository.findById(id).orElseThrow(() -> ApiException.notFound("문의"));
        i.setAnswer(req.answer());
        i.setStatus(Inquiry.Status.ANSWERED);
        i.setAnsweredAt(LocalDateTime.now());
        notificationService.notify(i.getUserId(), "INQUIRY_ANSWERED",
                "문의 '%s'에 답변이 등록되었어요.".formatted(i.getTitle()), "/store/inquiries");
        return ApiResponse.ok(toDtos(List.of(i)).get(0));
    }

    private List<InquiryDto> toDtos(List<Inquiry> list) {
        Map<Long, String> names = names(list);
        return list.stream().map(i -> dto(i, names)).toList();
    }

    private Map<Long, String> names(List<Inquiry> list) {
        return userRepository.findAllById(list.stream().map(Inquiry::getUserId).collect(Collectors.toSet()))
                .stream().collect(Collectors.toMap(User::getId, User::getNickname));
    }

    private static InquiryDto dto(Inquiry i, Map<Long, String> names) {
        return new InquiryDto(i.getId(), i.getProductId(), i.getTitle(), i.getContent(), i.getStatus().name(),
                i.getAnswer(), i.getAnsweredAt(), i.getCreatedAt(), names.getOrDefault(i.getUserId(), "회원"));
    }

    private static String mask(String name) {
        if (name == null || name.isEmpty()) return "회원";
        return name.charAt(0) + "*".repeat(Math.max(1, name.length() - 1));
    }
}
