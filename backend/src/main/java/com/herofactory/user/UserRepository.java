package com.herofactory.user;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    boolean existsByNickname(String nickname);

    long countByCreatedAtGreaterThanEqual(LocalDateTime from);

    @Query("select u from User u where (:q is null or u.email like concat('%', :q, '%') or u.nickname like concat('%', :q, '%'))")
    Page<User> search(@Param("q") String q, Pageable pageable);
}
