package com.herofactory.common.util;

import jakarta.servlet.http.HttpServletRequest;

public final class ClientIp {
    private ClientIp() {}

    /**
     * 요청한 사용자의 IP. 하루 한도(IP당)와 생성 기록에 쓴다.
     * <p>
     * 헤더를 직접 읽지 않는다. 브라우저가 X-Real-IP 나 X-Forwarded-For 를 마음대로 붙여 보내면
     * 그 값을 믿는 순간 IP 한도를 피해 갈 수 있기 때문이다.
     * 대신 server.forward-headers-strategy=framework 로 켜 둔 ForwardedHeaderFilter 가
     * X-Forwarded-For 의 첫 값으로 getRemoteAddr() 를 바꿔 준다. 그 첫 값은 앞단 Caddy(pupoo)가
     * 실제 접속 주소로 새로 쓴 것이라(사용자가 보낸 X-Forwarded-For 는 버린다) 믿을 수 있다.
     */
    public static String of(HttpServletRequest request) {
        String ip = request.getRemoteAddr();
        if (ip == null || ip.isBlank()) return "unknown";
        return ip.length() > 64 ? ip.substring(0, 64) : ip;
    }
}
