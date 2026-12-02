package com.herofactory.generation;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "generations")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Generation {

    public enum Mode { OBJECT, SPRITE, UI, ANIMATION }

    public enum Status { QUEUED, RUNNING, SUCCEEDED, FAILED }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private Mode mode;

    @Column(nullable = false, length = 500)
    private String prompt;

    @Column(length = 40)
    private String style;

    @Column(name = "style_level", nullable = false)
    private int styleLevel;

    private Long seed;

    @Column(length = 500)
    private String options;

    @Column(name = "sketch_path")
    private String sketchPath;

    @Column(name = "result_path")
    private String resultPath;

    @Column(name = "thumb_path")
    private String thumbPath;

    @Column(length = 40)
    private String provider;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private Status status;

    @Column(length = 500)
    private String error;

    @Column(name = "duration_ms")
    private Integer durationMs;

    @Column(name = "is_public", nullable = false)
    private boolean isPublic;

    @Column(name = "share_token", length = 40)
    private String shareToken;

    @Column(name = "client_ip", length = 64)
    private String clientIp;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "completed_at")
    private LocalDateTime completedAt;

    public Generation(Long userId, Mode mode, String prompt, String style, int styleLevel, Long seed,
                      String options, String sketchPath, String clientIp) {
        this.userId = userId;
        this.mode = mode;
        this.prompt = prompt;
        this.style = style;
        this.styleLevel = styleLevel;
        this.seed = seed;
        this.options = options;
        this.sketchPath = sketchPath;
        this.clientIp = clientIp;
        this.status = Status.QUEUED;
        this.createdAt = LocalDateTime.now();
    }

    public void fail(String message) {
        this.status = Status.FAILED;
        this.error = message;
        this.completedAt = LocalDateTime.now();
    }
}
