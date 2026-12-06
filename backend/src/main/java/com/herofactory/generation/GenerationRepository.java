package com.herofactory.generation;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface GenerationRepository extends JpaRepository<Generation, Long> {

    /**
     * 내 결과. q 는 설명(prompt)에서 찾을 소문자 like 패턴('%기사%'), 없으면 null.
     * 설명 없이 스케치로 만든 것은 화면에 '캐릭터 스케치'처럼 보이므로, 그 이름에 검색어가 들어가는 모드(sketchModes)면 함께 찾는다.
     * sketchHit 이 false 면 sketchModes 는 무시한다(빈 목록을 in 에 넣지 않으려고 늘 한 개 이상을 넘긴다)
     */
    @Query("select g from Generation g where g.userId = :userId and (:mode is null or g.mode = :mode)"
            + " and (:q is null or lower(g.prompt) like :q"
            + " or (:sketchHit = true and (g.prompt is null or g.prompt = '') and g.mode in :sketchModes))")
    Page<Generation> findMine(@Param("userId") Long userId, @Param("mode") Generation.Mode mode, @Param("q") String q,
                              @Param("sketchHit") boolean sketchHit, @Param("sketchModes") Collection<Generation.Mode> sketchModes,
                              Pageable pageable);

    Optional<Generation> findByShareToken(String shareToken);

    List<Generation> findByStatusIn(Collection<Generation.Status> statuses);

    List<Generation> findByUserId(Long userId);

    List<Generation> findByStatusAndCreatedAtBefore(Generation.Status status, LocalDateTime before);

    @Query("select g from Generation g where (:status is null or g.status = :status) and (:mode is null or g.mode = :mode)")
    Page<Generation> search(@Param("status") Generation.Status status, @Param("mode") Generation.Mode mode, Pageable pageable);

    long countByCreatedAtGreaterThanEqual(LocalDateTime from);

    long countByCreatedAtGreaterThanEqualAndStatus(LocalDateTime from, Generation.Status status);

    @Query("select g.mode, count(g) from Generation g where g.createdAt >= :from group by g.mode")
    List<Object[]> countByModeSince(@Param("from") LocalDateTime from);
}
