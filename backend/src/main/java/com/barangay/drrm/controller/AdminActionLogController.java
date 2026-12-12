package com.barangay.drrm.controller;

import com.barangay.drrm.model.AdminActionLog;
import com.barangay.drrm.service.AdminActionLogService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;

/** The admin action log: who changed what, and when. Read-only; entries are written as changes happen. */
@RestController
@RequestMapping("/api/admin/action-logs")
@PreAuthorize("hasAnyRole('ADMIN', 'MAYOR')")
public class AdminActionLogController {

    private static final ZoneId LOCAL = ZoneId.of("Asia/Manila");

    public record Entry(Long id, UUID actorId, String actorName, String actorEmail, String actorRole, String action,
                        String targetType, String targetId, String summary, OffsetDateTime createdAt) {
        static Entry from(AdminActionLog log) {
            return new Entry(log.getId(), log.getActorId(), log.getActorName(), log.getActorEmail(), log.getActorRole(),
                    log.getAction(), log.getTargetType(), log.getTargetId(), log.getSummary(), log.getCreatedAt());
        }
    }

    public record LogPage(List<Entry> entries, int page, int totalPages, long totalEntries) {
    }

    private final AdminActionLogService service;

    public AdminActionLogController(AdminActionLogService service) {
        this.service = service;
    }

    /** Filters are all optional. from and to are dates (inclusive), read as Philippine time. */
    @GetMapping
    public ResponseEntity<LogPage> list(@RequestParam(required = false) String q,
                                        @RequestParam(required = false) String action,
                                        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
                                        @RequestParam(defaultValue = "0") int page,
                                        @RequestParam(defaultValue = "25") int size) {
        OffsetDateTime start = from == null ? null : from.atStartOfDay(LOCAL).toOffsetDateTime();
        OffsetDateTime end = to == null ? null : to.plusDays(1).atStartOfDay(LOCAL).toOffsetDateTime();
        var result = service.search(q, action, start, end, page, size);
        return ResponseEntity.ok(new LogPage(result.getContent().stream().map(Entry::from).toList(),
                result.getNumber(), result.getTotalPages(), result.getTotalElements()));
    }
}
