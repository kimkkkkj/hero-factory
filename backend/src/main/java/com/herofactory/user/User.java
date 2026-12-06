package com.herofactory.user;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "users")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class User {

    public enum Role { USER, ADMIN }

    public enum Status { ACTIVE, SUSPENDED }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 120)
    private String email;

    @Column(name = "password_hash", nullable = false, length = 100)
    private String passwordHash;

    @Column(nullable = false, length = 30)
    private String nickname;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private Role role = Role.USER;

    @Column(name = "guide_done", nullable = false)
    private boolean guideDone;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private Status status = Status.ACTIVE;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "last_login_at")
    private LocalDateTime lastLoginAt;

    @Column(name = "prev_login_at")
    private LocalDateTime prevLoginAt;

    @Column(name = "notify_done", nullable = false)
    private boolean notifyDone = true;

    @Column(name = "notify_failed", nullable = false)
    private boolean notifyFailed = true;

    /** 프로필 사진(저장소 상대 경로). null 이면 이니셜 원 */
    @Column(name = "avatar_path", length = 200)
    private String avatarPath;

    public User(String email, String passwordHash, String nickname, Role role) {
        this.email = email;
        this.passwordHash = passwordHash;
        this.nickname = nickname;
        this.role = role;
        this.createdAt = LocalDateTime.now();
    }

    /** 로그인할 때마다: 지난번 시각을 한 칸 뒤로 밀고 지금을 적는다. */
    public void markLogin() {
        this.prevLoginAt = this.lastLoginAt;
        this.lastLoginAt = LocalDateTime.now();
    }

    public boolean isAdmin() {
        return role == Role.ADMIN;
    }
}
