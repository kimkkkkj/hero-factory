package com.herofactory.user;

import com.herofactory.generation.UsageDto;

import java.time.LocalDateTime;

public record UserDto(
        Long id,
        String email,
        String nickname,
        String role,
        String status,
        LocalDateTime createdAt,
        boolean demo,
        UsageDto usage,
        LocalDateTime lastLoginAt,
        LocalDateTime prevLoginAt,
        boolean notifyDone,
        boolean notifyFailed,
        /** 프로필 사진 버전(바뀔 때마다 달라짐). 사진이 없으면 null */
        String avatar
) {}
