package com.herofactory.generation;

import com.herofactory.ai.AiClient;
import com.herofactory.auth.AuthUser;
import com.herofactory.common.response.ApiResponse;
import com.herofactory.common.response.PageResponse;
import com.herofactory.common.util.ClientIp;
import com.herofactory.user.UserService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;
import java.util.concurrent.TimeUnit;

@RestController
@RequestMapping("/api/generations")
@RequiredArgsConstructor
public class GenerationController {

    private final GenerationService service;
    private final GenerationWorker worker;
    private final UserService userService;

    /** 생성 요청 접수. 바로 id(QUEUED)를 돌려주고 실제 생성은 백그라운드에서 진행한다. */
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<GenerationDto> create(@AuthenticationPrincipal AuthUser me,
                                             @RequestParam String mode,
                                             @RequestParam(required = false) String prompt,
                                             @RequestParam(required = false) String style,
                                             @RequestParam(required = false) Integer styleLevel,
                                             @RequestParam(required = false) Long seed,
                                             @RequestParam(required = false) Integer cols,
                                             @RequestParam(required = false) Integer rows,
                                             @RequestParam(required = false) String action,
                                             @RequestParam(required = false) Integer frames,
                                             @RequestParam(required = false) Long baseGenerationId,
                                             @RequestPart(required = false) MultipartFile sketch,
                                             HttpServletRequest request) {
        var cmd = new GenerationService.CreateCommand(mode, prompt, style, styleLevel, seed, cols, rows, action,
                frames, baseGenerationId, sketch);
        GenerationDto dto = service.create(me, cmd, ClientIp.of(request));
        worker.submit(dto.id());
        return ApiResponse.ok(dto);
    }

    @GetMapping
    public ApiResponse<PageResponse<GenerationDto>> list(@AuthenticationPrincipal AuthUser me,
                                                         @RequestParam(required = false) String mode,
                                                         @RequestParam(required = false) String q,
                                                         @RequestParam(defaultValue = "0") int page,
                                                         @RequestParam(defaultValue = "12") int size) {
        return ApiResponse.ok(service.list(me, mode, q, page, size));
    }

    @GetMapping("/usage")
    public ApiResponse<UsageDto> usage(@AuthenticationPrincipal AuthUser me) {
        return ApiResponse.ok(userService.me(me.id()).usage());
    }

    /** 내 결과 이미지 전부를 ZIP 으로 받기(마이페이지). */
    @GetMapping("/export")
    public ResponseEntity<byte[]> export(@AuthenticationPrincipal AuthUser me) {
        HttpHeaders h = new HttpHeaders();
        h.setContentType(MediaType.parseMediaType("application/zip"));
        h.setContentDisposition(ContentDisposition.attachment().filename("herofactory-resources.zip", StandardCharsets.UTF_8).build());
        return ResponseEntity.ok().headers(h).body(service.exportZip(me));
    }

    @GetMapping("/{id}")
    public ApiResponse<GenerationDto> get(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) {
        return ApiResponse.ok(service.get(me, id));
    }

    @GetMapping("/{id}/image")
    public ResponseEntity<byte[]> image(@AuthenticationPrincipal AuthUser me, @PathVariable Long id,
                                        @RequestParam(defaultValue = "result") String variant,
                                        @RequestParam(defaultValue = "false") boolean download) {
        return imageResponse(service.image(me, id, variant), download);
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) {
        service.delete(me, id);
        return ApiResponse.ok();
    }

    public record ShareRequest(boolean enabled) {}

    @PatchMapping("/{id}/share")
    public ApiResponse<GenerationDto> share(@AuthenticationPrincipal AuthUser me, @PathVariable Long id,
                                            @RequestBody ShareRequest req) {
        return ApiResponse.ok(service.setShare(me, id, req.enabled()));
    }

    public record RecommendRequest(String prompt, String mode) {}

    @PostMapping("/recommend")
    public ApiResponse<AiClient.Recommendation> recommend(@AuthenticationPrincipal AuthUser me,
                                                          @RequestBody RecommendRequest req) {
        return ApiResponse.ok(service.recommend(me, req.prompt(), req.mode()));
    }

    static ResponseEntity<byte[]> imageResponse(GenerationService.ImageFile f, boolean download) {
        HttpHeaders h = new HttpHeaders();
        h.setContentType(MediaType.parseMediaType(f.contentType()));
        h.setCacheControl(CacheControl.maxAge(10, TimeUnit.MINUTES).cachePrivate());
        if (download) {
            h.setContentDisposition(ContentDisposition.attachment().filename(f.filename(), StandardCharsets.UTF_8).build());
        }
        return ResponseEntity.ok().headers(h).body(f.bytes());
    }
}
