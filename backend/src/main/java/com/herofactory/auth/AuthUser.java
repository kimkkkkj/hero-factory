package com.herofactory.auth;

import com.herofactory.user.User;

/** SecurityContext에 담기는 로그인 사용자 정보. */
public record AuthUser(Long id, String email, User.Role role) {
    public boolean isAdmin() {
        return role == User.Role.ADMIN;
    }
}
