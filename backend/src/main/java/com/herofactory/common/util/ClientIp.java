package com.herofactory.common.util;

import jakarta.servlet.http.HttpServletRequest;

public final class ClientIp {
    private ClientIp() {}

    /** nginx 뒤에서 동작하므로 X-Real-IP, 없으면 X-Forwarded-For 첫 값, 없으면 원격 주소. */
    public static String of(HttpServletRequest request) {
        String real = request.getHeader("X-Real-IP");
        if (real != null && !real.isBlank()) {
            return truncate(real.trim());
        }
        String xff = request.getHeader("X-Forwarded-For");
        if (xff != null && !xff.isBlank()) {
            return truncate(xff.split(",")[0].trim());
        }
        return truncate(request.getRemoteAddr());
    }

    private static String truncate(String ip) {
        return ip == null ? "unknown" : (ip.length() > 64 ? ip.substring(0, 64) : ip);
    }
}
