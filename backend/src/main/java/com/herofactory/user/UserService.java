package com.herofactory.user;

import com.herofactory.common.config.AppProperties;
import com.herofactory.common.exception.ApiException;
import com.herofactory.common.storage.StorageService;
import com.herofactory.generation.Generation;
import com.herofactory.generation.GenerationRepository;
import com.herofactory.generation.UsageLimitService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final UsageLimitService usageLimitService;
    private final AppProperties props;
    private final PasswordEncoder passwordEncoder;
    private final GenerationRepository generationRepository;
    private final StorageService storage;

    public User get(Long id) {
        return userRepository.findById(id).orElseThrow(() -> ApiException.notFound("회원"));
    }

    public UserDto toDto(User u) {
        return new UserDto(u.getId(), u.getEmail(), u.getNickname(), u.getRole().name(),
                u.getStatus().name(), u.getCreatedAt(),
                isDemo(u),
                usageLimitService.usageOf(u),
                u.getLastLoginAt(), u.getPrevLoginAt(),
                u.isNotifyDone(), u.isNotifyFailed());
    }

    @Transactional(readOnly = true)
    public UserDto me(Long id) {
        return toDto(get(id));
    }

    private boolean isDemo(User u) {
        return u.getEmail().equalsIgnoreCase(props.demo().email());
    }

    /** 알림 받기 설정(생성 완료 · 실패). null 은 그대로 둔다. */
    @Transactional
    public UserDto changeNotify(Long id, Boolean done, Boolean failed) {
        User u = get(id);
        if (isDemo(u)) throw ApiException.forbidden("데모 계정은 설정을 바꿀 수 없어요.");
        if (done != null) u.setNotifyDone(done);
        if (failed != null) u.setNotifyFailed(failed);
        return toDto(u);
    }

    @Transactional
    public UserDto changeNickname(Long id, String nickname) {
        User u = get(id);
        if (isDemo(u)) throw ApiException.forbidden("데모 계정은 정보를 바꿀 수 없어요.");
        String name = nickname.trim();
        if (name.length() < 2 || name.length() > 12) throw ApiException.badRequest("닉네임은 2~12자로 입력해 주세요.");
        if (!name.equals(u.getNickname()) && userRepository.existsByNickname(name)) {
            throw ApiException.conflict("이미 사용 중인 닉네임입니다.");
        }
        u.setNickname(name);
        return toDto(u);
    }

    @Transactional
    public UserDto changePassword(Long id, String current, String next) {
        User u = get(id);
        if (isDemo(u)) throw ApiException.forbidden("데모 계정은 정보를 바꿀 수 없어요.");
        if (!passwordEncoder.matches(current, u.getPasswordHash())) throw ApiException.badRequest("지금 비밀번호가 맞지 않아요.");
        if (passwordEncoder.matches(next, u.getPasswordHash())) throw ApiException.badRequest("지금과 다른 비밀번호를 입력해 주세요.");
        u.setPasswordHash(passwordEncoder.encode(next));
        return toDto(u);
    }

    /**
     * 회원 탈퇴: 비밀번호를 한 번 더 확인하고, 만든 결과의 이미지 파일까지 지운 뒤 계정을 지운다.
     * 생성 기록 · 알림은 DB 에서 함께 지워진다(ON DELETE CASCADE).
     */
    @Transactional
    public void withdraw(Long id, String password) {
        User u = get(id);
        if (isDemo(u)) throw ApiException.forbidden("데모 계정은 탈퇴할 수 없어요.");
        if (u.isAdmin()) throw ApiException.forbidden("관리자 계정은 탈퇴할 수 없어요.");
        if (password == null || !passwordEncoder.matches(password, u.getPasswordHash())) {
            throw ApiException.badRequest("비밀번호가 맞지 않아요.");
        }
        List<Generation> mine = generationRepository.findByUserId(id);
        boolean working = mine.stream().anyMatch(g -> g.getStatus() == Generation.Status.QUEUED || g.getStatus() == Generation.Status.RUNNING);
        if (working) throw ApiException.conflict("만드는 중인 작업이 끝난 뒤에 탈퇴할 수 있어요.");
        for (Generation g : mine) {
            storage.delete(g.getSketchPath());
            storage.delete(g.getResultPath());
            storage.delete(g.getThumbPath());
        }
        generationRepository.deleteAll(mine);
        userRepository.delete(u);
    }
}
