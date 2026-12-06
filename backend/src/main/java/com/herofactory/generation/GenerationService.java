package com.herofactory.generation;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.herofactory.ai.AiClient;
import com.herofactory.ai.AiClientException;
import com.herofactory.auth.AuthUser;
import com.herofactory.common.exception.ApiException;
import com.herofactory.common.response.PageResponse;
import com.herofactory.common.storage.ImageUtil;
import com.herofactory.common.storage.StorageService;
import com.herofactory.user.User;
import com.herofactory.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;
import java.security.SecureRandom;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class GenerationService {

    public static final int MAX_PROMPT = 300;
    public static final long MAX_UPLOAD = 5L * 1024 * 1024;
    private static final SecureRandom RANDOM = new SecureRandom();

    private final GenerationRepository repository;
    private final UserRepository userRepository;
    private final UsageLimitService usageLimitService;
    private final StorageService storage;
    private final AiClient aiClient;
    private final ObjectMapper objectMapper;

    public record CreateCommand(
            String mode, String prompt, String style, Integer styleLevel, Long seed,
            Integer cols, Integer rows, String action, Integer frames,
            Long baseGenerationId, MultipartFile sketch) {}

    @Transactional
    public GenerationDto create(AuthUser me, CreateCommand cmd, String ip) {
        User user = userRepository.findById(me.id()).orElseThrow(() -> ApiException.notFound("회원"));
        Generation.Mode mode = parseMode(cmd.mode());
        String prompt = cmd.prompt() == null ? "" : cmd.prompt().trim();
        if (prompt.length() > MAX_PROMPT) {
            throw ApiException.badRequest("설명은 %d자 이내로 입력해 주세요.".formatted(MAX_PROMPT));
        }

        // 모든 모드에서 스케치를 받는다(스프라이트 · 애니메이션은 캐릭터 디자인, UI 는 모양 · 배치 참고로 쓴다).
        byte[] sketch = readUpload(cmd.sketch());
        if (mode == Generation.Mode.ANIMATION && cmd.baseGenerationId() != null) {
            Generation base = repository.findById(cmd.baseGenerationId())
                    .filter(g -> g.getUserId().equals(me.id()) && g.getStatus() == Generation.Status.SUCCEEDED)
                    .orElseThrow(() -> ApiException.badRequest("기준 캐릭터로 쓸 결과를 찾을 수 없습니다."));
            sketch = storage.read(base.getResultPath());
        }
        if (prompt.isEmpty() && sketch == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "EMPTY_INPUT",
                    "이미지를 생성하려면 캔버스에 그림을 그리거나 설명을 입력해 주세요.");
        }

        String style = GenerationOptions.normalizeStyle(cmd.style());
        int level = cmd.styleLevel() == null ? 50 : Math.max(0, Math.min(100, cmd.styleLevel()));
        long seed = cmd.seed() == null || cmd.seed() < 0 ? RANDOM.nextInt(Integer.MAX_VALUE) : cmd.seed();
        Map<String, Object> options = GenerationOptions.build(mode, cmd.cols(), cmd.rows(), cmd.action(), cmd.frames());

        // 비용 보호: 모든 검증이 끝난 뒤 횟수를 차감한다.
        usageLimitService.reserve(user, ip);

        String sketchPath = sketch == null ? null : storage.save("sketches", "png", ImageUtil.toPng(sketch));
        Generation g = new Generation(me.id(), mode, prompt, style, level, seed, toJson(options), sketchPath, ip);
        return toDto(repository.save(g));
    }

    private byte[] readUpload(MultipartFile file) {
        if (file == null || file.isEmpty()) return null;
        if (file.getSize() > MAX_UPLOAD) throw ApiException.badRequest("이미지는 5MB 이하만 올릴 수 있습니다.");
        try {
            byte[] bytes = file.getBytes();
            if (ImageUtil.detectFormat(bytes) == null) {
                throw ApiException.badRequest("PNG, JPG, WebP 이미지만 올릴 수 있습니다.");
            }
            return bytes;
        } catch (IOException e) {
            throw ApiException.badRequest("이미지를 읽지 못했습니다.");
        }
    }

    @Transactional(readOnly = true)
    public GenerationDto get(AuthUser me, Long id) {
        return toDto(owned(me, id));
    }

    @Transactional(readOnly = true)
    public PageResponse<GenerationDto> list(AuthUser me, String mode, String query, int page, int size) {
        Generation.Mode m = mode == null || mode.isBlank() || "ALL".equalsIgnoreCase(mode) ? null : parseMode(mode);
        String raw = query == null ? "" : query.strip().toLowerCase();
        String q = raw.isEmpty() ? null : "%" + likeEscape(raw) + "%";
        // 설명 없는 스케치 결과의 화면 이름('캐릭터 스케치' 등)에 검색어가 들어가는 모드
        List<Generation.Mode> sketchModes = raw.isEmpty() ? List.of() : SKETCH_NAME.entrySet().stream()
                .filter(e -> e.getValue().toLowerCase().contains(raw)).map(Map.Entry::getKey).toList();
        var p = repository.findMine(me.id(), m, q, !sketchModes.isEmpty(),
                sketchModes.isEmpty() ? List.of(Generation.Mode.OBJECT) : sketchModes,
                PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 60), Sort.by(Sort.Direction.DESC, "createdAt")));
        return PageResponse.of(p, this::toDto);
    }

    /** 프런트 작업함이 설명 없는 결과에 붙이는 이름(workItem.js 의 sketchTitle 과 같게) */
    private static final Map<Generation.Mode, String> SKETCH_NAME = Map.of(
            Generation.Mode.OBJECT, "캐릭터 스케치",
            Generation.Mode.SPRITE, "스프라이트 시트 스케치",
            Generation.Mode.UI, "UI 스케치",
            Generation.Mode.ANIMATION, "애니메이션 스케치");

    /** like 의 와일드카드(% _)를 글자 그대로 찾도록 지운다(검색어에 들어 있어도 아무 글자나 맞지 않게) */
    private static String likeEscape(String s) {
        return s.replace("%", "").replace("_", "");
    }

    @Transactional
    public void delete(AuthUser me, Long id) {
        Generation g = owned(me, id);
        if (g.getStatus() == Generation.Status.QUEUED || g.getStatus() == Generation.Status.RUNNING) {
            throw ApiException.conflict("생성 중인 작업은 끝난 뒤에 삭제할 수 있어요.");
        }
        storage.delete(g.getSketchPath());
        storage.delete(g.getResultPath());
        storage.delete(g.getThumbPath());
        repository.delete(g);
    }

    @Transactional
    public GenerationDto setShare(AuthUser me, Long id, boolean enabled) {
        Generation g = owned(me, id);
        if (enabled && g.getStatus() != Generation.Status.SUCCEEDED) {
            throw ApiException.badRequest("완성된 이미지만 공유할 수 있어요.");
        }
        g.setPublic(enabled);
        if (enabled && g.getShareToken() == null) {
            g.setShareToken(UUID.randomUUID().toString().replace("-", ""));
        }
        return toDto(g);
    }

    @Transactional(readOnly = true)
    public ImageFile image(AuthUser me, Long id, String variant) {
        Generation g = owned(me, id);
        return imageOf(g, variant);
    }

    public ImageFile imageOf(Generation g, String variant) {
        String path = switch (variant == null ? "result" : variant) {
            case "thumb" -> g.getThumbPath() != null ? g.getThumbPath() : g.getResultPath();
            case "sketch" -> g.getSketchPath();
            default -> g.getResultPath();
        };
        if (path == null || !storage.exists(path)) throw ApiException.notFound("이미지");
        return new ImageFile(storage.read(path), ImageUtil.contentTypeOf(path),
                "herofactory-%s-%d.%s".formatted(g.getMode().name().toLowerCase(), g.getId(),
                        path.substring(path.lastIndexOf('.') + 1)));
    }

    public record ImageFile(byte[] bytes, String contentType, String filename) {}

    /** 내 결과 이미지(완성된 것) 전부를 ZIP 하나로 묶는다. */
    @Transactional(readOnly = true)
    public byte[] exportZip(AuthUser me) {
        List<Generation> done = repository.findByUserId(me.id()).stream()
                .filter(g -> g.getStatus() == Generation.Status.SUCCEEDED && g.getResultPath() != null && storage.exists(g.getResultPath()))
                .toList();
        if (done.isEmpty()) throw ApiException.notFound("받을 결과");
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        try (ZipOutputStream zip = new ZipOutputStream(out)) {
            for (Generation g : done) {
                ImageFile f = imageOf(g, "result");
                zip.putNextEntry(new ZipEntry(f.filename()));
                zip.write(f.bytes());
                zip.closeEntry();
            }
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        return out.toByteArray();
    }

    @Transactional
    public AiClient.Recommendation recommend(AuthUser me, String prompt, String mode) {
        User user = userRepository.findById(me.id()).orElseThrow(() -> ApiException.notFound("회원"));
        Generation.Mode m = parseMode(mode == null ? "OBJECT" : mode);
        String p = prompt == null ? "" : prompt.trim();
        if (p.length() > MAX_PROMPT) p = p.substring(0, MAX_PROMPT);
        usageLimitService.reserveRecommend(user);
        try {
            return aiClient.recommend(p, m.name().toLowerCase());
        } catch (AiClientException e) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, e.getCode(), e.getMessage());
        }
    }

    Generation owned(AuthUser me, Long id) {
        Generation g = repository.findById(id).orElseThrow(() -> ApiException.notFound("생성 기록"));
        if (!g.getUserId().equals(me.id()) && !me.isAdmin()) throw ApiException.notFound("생성 기록");
        return g;
    }

    public static Generation.Mode parseMode(String mode) {
        if (mode == null) throw ApiException.badRequest("모드를 선택해 주세요.");
        return switch (mode.trim().toUpperCase()) {
            case "OBJECT" -> Generation.Mode.OBJECT;
            case "SPRITE", "SPRITE_SHEET" -> Generation.Mode.SPRITE;
            case "UI", "UI_UX" -> Generation.Mode.UI;
            case "ANIMATION" -> Generation.Mode.ANIMATION;
            default -> throw ApiException.badRequest("지원하지 않는 모드입니다.");
        };
    }

    String toJson(Map<String, Object> options) {
        try {
            return objectMapper.writeValueAsString(options);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException(e);
        }
    }

    public Map<String, Object> parseOptions(String json) {
        if (json == null || json.isBlank()) return Map.of();
        try {
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (JsonProcessingException e) {
            return Map.of();
        }
    }

    public GenerationDto toDto(Generation g) {
        return new GenerationDto(g.getId(), g.getMode().name(), g.getPrompt(), g.getStyle(), g.getStyleLevel(),
                g.getSeed(), parseOptions(g.getOptions()), g.getStatus().name(), g.getError(), g.getProvider(),
                g.getDurationMs(), g.isPublic(), g.isPublic() ? g.getShareToken() : null, g.getSketchPath() != null,
                g.getCreatedAt(), g.getCompletedAt());
    }
}
