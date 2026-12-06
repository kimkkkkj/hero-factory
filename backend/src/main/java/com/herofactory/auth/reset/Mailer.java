package com.herofactory.auth.reset;

/** 메일 보내기. 설정(app.mail.provider)에 따라 log(로그에만 남김) 또는 smtp(실제 발송). */
public interface Mailer {
    void send(String to, String subject, String body);
}
