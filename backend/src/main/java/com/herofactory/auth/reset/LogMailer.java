package com.herofactory.auth.reset;

import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/** 개발용: 메일을 보내지 않고 내용을 서버 로그에 남긴다(재설정 링크를 로그에서 복사해 쓴다). */
@Slf4j
@Component
@ConditionalOnProperty(prefix = "app.mail", name = "provider", havingValue = "log")
public class LogMailer implements Mailer {
    @Override
    public void send(String to, String subject, String body) {
        log.info("[메일 대신 로그] to={} subject={}\n{}", to, subject, body);
    }
}
