package com.herofactory.common.config;

import com.herofactory.user.User;
import com.herofactory.user.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * 첫 실행 시드: 관리자(ADMIN_EMAIL/ADMIN_PASSWORD), 데모 계정.
 * 이미 있으면 건너뛴다.
 */
@Slf4j
@Component
@Order(1)
@RequiredArgsConstructor
public class DataSeeder implements ApplicationRunner {

    private final AppProperties props;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!props.seed().enabled()) return;
        if (userRepository.findByEmail(props.admin().email()).isEmpty()) {
            userRepository.save(new User(props.admin().email(), passwordEncoder.encode(props.admin().password()), "관리자", User.Role.ADMIN));
            log.info("Seed: admin account created ({})", props.admin().email());
        }
        if (userRepository.findByEmail(props.demo().email()).isEmpty()) {
            userRepository.save(new User(props.demo().email(), passwordEncoder.encode(props.demo().password()), "데모회원", User.Role.USER));
            log.info("Seed: demo account created");
        }
    }
}
