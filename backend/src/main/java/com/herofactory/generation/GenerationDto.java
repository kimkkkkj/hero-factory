package com.herofactory.generation;

import java.time.LocalDateTime;
import java.util.Map;

public record GenerationDto(
        Long id,
        String mode,
        String prompt,
        String style,
        int styleLevel,
        Long seed,
        Map<String, Object> options,
        String status,
        String error,
        String provider,
        Integer durationMs,
        boolean isPublic,
        String shareToken,
        boolean hasSketch,
        LocalDateTime createdAt,
        LocalDateTime completedAt
) {}
