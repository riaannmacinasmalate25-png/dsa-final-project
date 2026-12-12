package com.barangay.drrm.repository;

import com.barangay.drrm.model.AdminActionLog;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.OffsetDateTime;

public interface AdminActionLogRepository extends JpaRepository<AdminActionLog, Long> {

    /**
     * Newest first. Nothing here may be null (Postgres cannot type a null parameter in "? is null"):
     * pass "%" for no text filter, "" for any action, and a wide from/to range for no date filter.
     * Text matches the admin's name or email, or the summary; from is inclusive and to is exclusive.
     */
    @Query("""
            select l from AdminActionLog l
            where (:action = '' or l.action = :action)
              and l.createdAt >= :from
              and l.createdAt < :to
              and (lower(coalesce(l.actorName, '')) like :text
                   or lower(coalesce(l.actorEmail, '')) like :text
                   or lower(coalesce(l.summary, '')) like :text)
            order by l.createdAt desc, l.id desc""")
    Page<AdminActionLog> search(@Param("text") String text,
                                @Param("action") String action,
                                @Param("from") OffsetDateTime from,
                                @Param("to") OffsetDateTime to,
                                Pageable pageable);
}
