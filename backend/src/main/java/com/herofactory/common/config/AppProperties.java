package com.herofactory.common.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.List;

@ConfigurationProperties(prefix = "app")
public record AppProperties(
        String basePath,
        Jwt jwt,
        Account admin,
        Account demo,
        Ai ai,
        Limits limits,
        Storage storage,
        Seed seed,
        Cors cors
) {
    public record Jwt(String secret, int expirationHours) {}

    public record Account(String email, String password) {}

    public record Ai(String url, String internalKey, int timeoutSeconds) {}

    /** 생성 비용 보호용 하루 상한. 관리자는 적용하지 않는다. */
    public record Limits(int freeDaily, int subscriberDaily, int globalDaily, int ipDaily, int recommendDaily) {}

    public record Storage(String dir, int tempRetentionHours, int failedRetentionDays) {}

    public record Seed(boolean enabled) {}

    public record Cors(List<String> allowedOrigins) {}
}
