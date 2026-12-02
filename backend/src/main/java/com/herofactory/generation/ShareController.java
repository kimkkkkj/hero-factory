package com.herofactory.generation;

import com.herofactory.common.exception.ApiException;
import com.herofactory.common.response.ApiResponse;
import com.herofactory.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.Map;

/** 로그인 없이 보는 공개 공유 페이지용 API. 소유자가 공유를 끄면 404. */
@RestController
@RequestMapping("/api/share")
@RequiredArgsConstructor
public class ShareController {

    private final GenerationRepository repository;
    private final GenerationService service;
    private final UserRepository userRepository;

    public record SharedDto(String token, String mode, String prompt, String style, int styleLevel, Long seed,
                            Map<String, Object> options, String author, LocalDateTime createdAt) {}

    @GetMapping("/{token}")
    @Transactional(readOnly = true)
    public ApiResponse<SharedDto> get(@PathVariable String token) {
        Generation g = find(token);
        String author = userRepository.findById(g.getUserId()).map(u -> u.getNickname()).orElse("알 수 없음");
        return ApiResponse.ok(new SharedDto(token, g.getMode().name(), g.getPrompt(), g.getStyle(), g.getStyleLevel(),
                g.getSeed(), service.parseOptions(g.getOptions()), author, g.getCreatedAt()));
    }

    @GetMapping("/{token}/image")
    @Transactional(readOnly = true)
    public ResponseEntity<byte[]> image(@PathVariable String token,
                                        @RequestParam(defaultValue = "result") String variant,
                                        @RequestParam(defaultValue = "false") boolean download) {
        String v = "thumb".equals(variant) ? "thumb" : "result";
        return GenerationController.imageResponse(service.imageOf(find(token), v), download);
    }

    private Generation find(String token) {
        return repository.findByShareToken(token)
                .filter(Generation::isPublic)
                .filter(g -> g.getStatus() == Generation.Status.SUCCEEDED)
                .orElseThrow(() -> ApiException.notFound("공유된 이미지"));
    }
}
