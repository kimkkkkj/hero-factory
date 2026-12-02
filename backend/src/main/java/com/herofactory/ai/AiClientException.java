package com.herofactory.ai;

/** ai 서버 호출 실패. message는 사용자에게 그대로 보여줄 한국어 문장이다. */
public class AiClientException extends RuntimeException {
    private final String code;

    public AiClientException(String code, String userMessage) {
        super(userMessage);
        this.code = code;
    }

    public AiClientException(String code, String userMessage, Throwable cause) {
        super(userMessage, cause);
        this.code = code;
    }

    public String getCode() {
        return code;
    }
}
