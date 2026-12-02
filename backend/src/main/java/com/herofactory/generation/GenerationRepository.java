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

    @Query("select g from Generation g where g.userId = :userId and (:mode is null or g.mode = :mode)")
    Page<Generation> findMine(@Param("userId") Long userId, @Param("mode") Generation.Mode mode, Pageable pageable);

    Optional<Generation> findByShareToken(String shareToken);

    List<Generation> findByStatusIn(Collection<Generation.Status> statuses);

    List<Generation> findByStatusAndCreatedAtBefore(Generation.Status status, LocalDateTime before);

    @Query("select g from Generation g where (:status is null or g.status = :status) and (:mode is null or g.mode = :mode)")
    Page<Generation> search(@Param("status") Generation.Status status, @Param("mode") Generation.Mode mode, Pageable pageable);

    long countByCreatedAtGreaterThanEqual(LocalDateTime from);

    long countByCreatedAtGreaterThanEqualAndStatus(LocalDateTime from, Generation.Status status);

    @Query("select g.mode, count(g) from Generation g where g.createdAt >= :from group by g.mode")
    List<Object[]> countByModeSince(@Param("from") LocalDateTime from);
}
