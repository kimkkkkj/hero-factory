package com.herofactory.common.storage;

import com.herofactory.common.config.AppProperties;
import com.herofactory.common.exception.ApiException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.util.UUID;

/**
 * 서버 디스크(볼륨)에 파일을 저장한다. DB에는 저장소 기준 상대 경로만 기록한다.
 * 경로 구조: {category}/{yyyy}/{MM}/{uuid}.{ext}
 */
@Slf4j
@Service
public class StorageService {

    private final Path root;

    public StorageService(AppProperties props) {
        this.root = Path.of(props.storage().dir()).toAbsolutePath().normalize();
        try {
            Files.createDirectories(root);
        } catch (IOException e) {
            throw new UncheckedIOException("저장소 폴더를 만들 수 없습니다: " + root, e);
        }
        log.info("Storage root: {}", root);
    }

    public Path root() {
        return root;
    }

    public String save(String category, String ext, byte[] bytes) {
        LocalDate d = LocalDate.now();
        String rel = "%s/%d/%02d/%s.%s".formatted(category, d.getYear(), d.getMonthValue(), UUID.randomUUID(), ext);
        Path target = resolve(rel);
        try {
            Files.createDirectories(target.getParent());
            Files.write(target, bytes);
        } catch (IOException e) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "STORAGE", "파일을 저장하지 못했습니다.");
        }
        return rel;
    }

    public byte[] read(String rel) {
        if (rel == null) throw ApiException.notFound("파일");
        try {
            return Files.readAllBytes(resolve(rel));
        } catch (IOException e) {
            throw ApiException.notFound("파일");
        }
    }

    public boolean exists(String rel) {
        return rel != null && Files.isRegularFile(resolve(rel));
    }

    public void delete(String rel) {
        if (rel == null) return;
        try {
            Files.deleteIfExists(resolve(rel));
        } catch (IOException e) {
            log.warn("파일 삭제 실패: {}", rel);
        }
    }

    /** 저장소 밖으로 나가는 경로(../)를 막는다. */
    public Path resolve(String rel) {
        Path p = root.resolve(rel).normalize();
        if (!p.startsWith(root)) {
            throw ApiException.badRequest("잘못된 파일 경로입니다.");
        }
        return p;
    }
}
