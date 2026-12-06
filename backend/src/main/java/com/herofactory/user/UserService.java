package com.herofactory.user;

import com.herofactory.common.config.AppProperties;
import com.herofactory.common.exception.ApiException;
import com.herofactory.common.storage.ImageUtil;
import com.herofactory.common.storage.StorageService;
import com.herofactory.generation.Generation;
import com.herofactory.generation.GenerationRepository;
import com.herofactory.generation.UsageLimitService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.awt.image.BufferedImage;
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
                u.isNotifyDone(), u.isNotifyFailed(),
                avatarVersion(u.getAvatarPath()));
    }

    /** 경로의 파일 이름(uuid)을 버전으로 쓴다: 사진을 바꾸면 화면이 새로 받는다 */
    private static String avatarVersion(String path) {
        if (path == null) return null;
        String name = path.substring(path.lastIndexOf('/') + 1);
        int dot = name.indexOf('.');
        return dot > 0 ? name.substring(0, dot) : name;
    }

    /** 프로필 사진 크기(정사각형 한 변) */
    private static final int AVATAR_SIDE = 256;

    /** 프로필 사진 바꾸기: 가운데를 정사각형으로 잘라 256px PNG 로 저장하고, 전 사진은 지운다. */
    @Transactional
    public UserDto changeAvatar(Long id, byte[] bytes) {
        User u = get(id);
        if (isDemo(u)) throw ApiException.forbidden("데모 계정은 프로필 사진을 바꿀 수 없습니다.");
        if (bytes == null || bytes.length == 0) throw ApiException.badRequest("사진 파일을 골라 주세요.");
        if (ImageUtil.detectFormat(bytes) == null) throw ApiException.badRequest("PNG, JPG, WebP 사진만 올릴 수 있습니다.");
        BufferedImage src = ImageUtil.read(bytes);
        int side = Math.min(src.getWidth(), src.getHeight());
        BufferedImage square = src.getSubimage((src.getWidth() - side) / 2, (src.getHeight() - side) / 2, side, side);
        String old = u.getAvatarPath();
        u.setAvatarPath(storage.save("avatars", "png", ImageUtil.writePng(ImageUtil.resize(square, AVATAR_SIDE))));
        storage.delete(old);
        return toDto(u);
    }

    @Transactional
    public UserDto removeAvatar(Long id) {
        User u = get(id);
        if (isDemo(u)) throw ApiException.forbidden("데모 계정은 프로필 사진을 바꿀 수 없습니다.");
        storage.delete(u.getAvatarPath());
        u.setAvatarPath(null);
        return toDto(u);
    }

    @Transactional(readOnly = true)
    public byte[] avatar(Long id) {
        String path = get(id).getAvatarPath();
        if (path == null || !storage.exists(path)) throw ApiException.notFound("프로필 사진");
        return storage.read(path);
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
        storage.delete(u.getAvatarPath());
        userRepository.delete(u);
    }
}
