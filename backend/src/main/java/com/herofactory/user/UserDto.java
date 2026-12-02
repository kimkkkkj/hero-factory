package com.herofactory.user;

import com.herofactory.generation.UsageDto;

import java.time.LocalDateTime;

public record UserDto(
        Long id,
        String email,
        String nickname,
        String role,
        boolean guideDone,
        String status,
        LocalDateTime createdAt,
        boolean demo,
        UsageDto usage
) {}
