package com.herofactory.user;

import com.herofactory.common.config.AppProperties;
import com.herofactory.common.exception.ApiException;
import com.herofactory.generation.UsageLimitService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final UsageLimitService usageLimitService;
    private final AppProperties props;

    public User get(Long id) {
        return userRepository.findById(id).orElseThrow(() -> ApiException.notFound("회원"));
    }

    public UserDto toDto(User u) {
        return new UserDto(u.getId(), u.getEmail(), u.getNickname(), u.getRole().name(),
                u.isGuideDone(), u.getStatus().name(), u.getCreatedAt(),
                u.getEmail().equalsIgnoreCase(props.demo().email()),
                usageLimitService.usageOf(u));
    }

    @Transactional(readOnly = true)
    public UserDto me(Long id) {
        return toDto(get(id));
    }

    @Transactional
    public UserDto setGuideDone(Long id, boolean done) {
        User u = get(id);
        u.setGuideDone(done);
        return toDto(u);
    }
}
