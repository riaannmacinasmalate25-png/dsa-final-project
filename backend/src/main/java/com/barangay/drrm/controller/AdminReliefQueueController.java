package com.barangay.drrm.controller;

import com.barangay.drrm.model.ReliefBatch;
import com.barangay.drrm.model.ReliefRequest;
import com.barangay.drrm.repository.ReliefRequestRepository;
import com.barangay.drrm.service.ReliefBundleService;
import com.barangay.drrm.service.IdUploadStorage;
import com.barangay.drrm.service.ReliefEnrolmentService;
import com.barangay.drrm.service.QueueOrderService;
import com.barangay.drrm.service.ReliefBatchService;
import com.barangay.drrm.service.ReliefBundleService;
import com.barangay.drrm.model.Bundle;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import com.barangay.drrm.dto.HouseholdDetailsDto;
import com.barangay.drrm.service.HouseholdDetailsService;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import com.barangay.drrm.util.FieldRules;
import java.util.Map;

/**
 * Admin Queue page (Relief Goods Distribution).
 *
 * GET  /api/admin/relief-queue/overview                         current batch, serving / next, totals, tab counts
 * PUT  /api/admin/relief-queue/batch                            save Distribution Configuration (date, time, site, capacity)
 * POST /api/admin/relief-queue/batch/activate                   banner ON: open registration (new batch after a closed one)
 * POST /api/admin/relief-queue/batch/deactivate                 banner OFF: close registration, clear claimed records
 * GET  /api/admin/relief-queue/requests                         every request still on the list, with household details
 * GET  /api/admin/relief-queue/requests?batch=2                 history: every request of batch 2, claimed ones included
 * GET  /api/admin/relief-queue/batches                          past and current batches (newest first) for the history menu
 * POST /api/admin/relief-queue/requests/{id}/claim              mark a request as CLAIMED (takes one ready bundle)
 * GET  /api/admin/relief-queue/bundles                         inventory bundles to choose for a batch
 * GET  /api/admin/relief-queue/requests/{id}/documents/{kind}   one uploaded ID (image or PDF)
 *
 * WARNING: these return names, contact numbers and ID images. The project has no login yet,
 * so protect /api/admin/** (e.g. Spring Security) before putting this online.
 */
@RestController
@RequestMapping("/api/admin/relief-queue")
public class AdminReliefQueueController {

    private final ReliefRequestRepository reliefRequestRepository;
    private final QueueOrderService queueOrder;
    private final ReliefBatchService batches;
    private final IdUploadStorage storage;
    private final ReliefBundleService bundles;
    private final ReliefEnrolmentService enrolment;
    private final HouseholdDetailsService householdDetailsService;

    public AdminReliefQueueController(
            ReliefRequestRepository reliefRequestRepository,
            QueueOrderService queueOrder,
            ReliefBatchService batches,
            IdUploadStorage storage,
            ReliefBundleService bundles,
            ReliefEnrolmentService enrolment,
            HouseholdDetailsService householdDetailsService) {

        this.reliefRequestRepository = reliefRequestRepository;
        this.queueOrder = queueOrder;
        this.batches = batches;
        this.storage = storage;
        this.bundles = bundles;
        this.enrolment = enrolment;
        this.householdDetailsService = householdDetailsService;
    }

    // ---------------------------------------------------------------- response shapes
    // (match frontend/src/services/adminQueue.ts)

    /** Current batch for the Distribution Configuration card. */
    public record DistributionView(int batchNumber, LocalDate date, LocalTime time, String location,
                                   Integer capacity, long registered, boolean active, boolean full,
                                   Long bundleId, String bundleName, Integer bundleReady) {
    }

    /** Body of PUT /batch. Dates as "2026-12-15", times as "09:30". */
    public record BatchConfigRequest(String date, String time, String location, Integer capacity, Long bundleId) {
    }

    public record ServingSlot(Integer queueNumber, String referenceNumber, String priorityLevel) {
    }

    public record Counts(long all, long unclaimed, long claimed) {
    }

    public record PriorityTotals(long high, long mid, long low) {
    }

    public record Overview(DistributionView distribution, ServingSlot serving, ServingSlot next,
                           PriorityTotals priorityTotals, Counts counts) {
    }

    /** One release of relief goods for the history menu. openedAt = when the admin released it. */
    public record BatchSummary(int batchNumber, OffsetDateTime openedAt, OffsetDateTime closedAt, boolean active,
                               LocalDate distributionDate, LocalTime scheduleTime, String location,
                               Integer capacity, long registered) {
    }

    /** kind: validId, pwdId, seniorCitizenId, singleParentId, pregnancyRecord */
    public record DocumentView(String kind, String label, String fileName, long sizeBytes, String url) {
    }

    public record RequestRow(
            Long id,
            String referenceNumber,
            String representativeName,
            String firstName,
            String middleInitial,
            String lastName,
            Integer batchNumber,
            String priorityLevel,
            Integer queueNumber,          // current place in line; null once claimed
            OffsetDateTime submittedAt,
            LocalDate scheduleDate,
            LocalTime scheduleTime,
            String site,
            String claimStatus,
            String contactNumber,
            String address,
            Integer age,
            Integer householdSize,
            List<String> vulnerabilities, // pwd, senior, single-parent, pregnant, children
            List<DocumentView> documents,
            String packageName,          // the inventory bundle of the household's batch
            String packageContents) {
    }

    // ---------------------------------------------------------------- endpoints

    @GetMapping("/requests/{id}/household")
    @PreAuthorize("hasAnyRole('ADMIN', 'MAYOR')")
    public HouseholdDetailsDto getHouseholdDetails(
            @PathVariable Long id) {

        return householdDetailsService.getHouseholdDetails(id);
    }

    @GetMapping("/overview")
    @PreAuthorize("hasAnyRole('ADMIN', 'MAYOR')")
    public Overview overview() {
        List<ReliefRequest> all = reliefRequestRepository.findAll().stream().filter(r -> !r.isArchived()).toList();
        List<ReliefRequest> line = queueOrder.servingOrder();

        long claimed = all.stream().filter(r -> !QueueOrderService.isWaiting(r)).count();
        long high = all.stream().filter(r -> QueueOrderService.priorityRank(r.getPriorityLevel()) == 0).count();
        long mid = all.stream().filter(r -> QueueOrderService.priorityRank(r.getPriorityLevel()) == 1).count();
        long low = all.size() - high - mid;

        DistributionView distribution = batchView();
        ServingSlot serving = line.size() > 0 ? slot(line.get(0), 1) : null;
        ServingSlot next = line.size() > 1 ? slot(line.get(1), 2) : null;

        return new Overview(distribution, serving, next,
                new PriorityTotals(high, mid, low),
                new Counts(all.size(), all.size() - claimed, claimed));
    }

    /** Past and current batches, newest first. */
    @GetMapping("/batches")
    @PreAuthorize("hasAnyRole('ADMIN', 'MAYOR')")
    public List<BatchSummary> batchHistory() {
        batches.current(); // makes sure batch 1 exists
        Map<Integer, Long> registered = new HashMap<>();
        for (ReliefRequest request : reliefRequestRepository.findAll()) {
            registered.merge(request.batchOrFirst(), 1L, Long::sum);
        }
        return batches.batchesByNumber().values().stream()
                .sorted(Comparator.comparing(ReliefBatch::getBatchNumber).reversed())
                .map(b -> new BatchSummary(b.getBatchNumber(), b.getOpenedAt(), b.getClosedAt(), b.isActive(),
                        b.getDistributionDate(), b.getScheduleTime(), b.getLocation(), b.getCapacity(),
                        registered.getOrDefault(b.getBatchNumber(), 0L)))
                .toList();
    }

    /**
     * Without ?batch: waiting households first in serving order, then claimed ones (newest first).
     * With ?batch=N: the history of batch N, every request in it including cleared claimed records.
     */
    @GetMapping("/requests")
    @PreAuthorize("hasAnyRole('ADMIN', 'MAYOR')")
    public List<RequestRow> requests(@RequestParam(required = false) Integer batch) {
        if (batch != null) {
            return batchRequests(batch);
        }
        List<ReliefRequest> line = queueOrder.servingOrder();
        Map<Integer, ReliefBatch> batchMap = batches.batchesByNumber();
        Map<Long, ReliefBundleService.PackageView> packs = new HashMap<>();
        List<RequestRow> rows = new ArrayList<>();
        for (int i = 0; i < line.size(); i++) {
            rows.add(toRow(line.get(i), i + 1, batchMap, packs));
        }
        reliefRequestRepository.findAll().stream()
                .filter(r -> !r.isArchived() && !QueueOrderService.isWaiting(r))
                .sorted(Comparator.comparing(ReliefRequest::getSubmittedAt,
                        Comparator.nullsLast(Comparator.<OffsetDateTime>naturalOrder())).reversed())
                .forEach(r -> rows.add(toRow(r, null, batchMap, packs)));
        return rows;
    }

    /* ---------------------------------------------------------------- batch: configuration and banner switch */

    @PutMapping("/batch")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> saveBatchConfig(@RequestBody BatchConfigRequest body) {
        Map<String, String> errors = new LinkedHashMap<>();

        LocalDate date = null;
        if (body.date() == null || body.date().isBlank()) {
            errors.put("date", "Distribution date is required.");
        } else {
            try {
                date = LocalDate.parse(body.date().trim());
            } catch (DateTimeParseException e) {
                errors.put("date", "Enter a valid date.");
            }
        }

        LocalTime time = null;
        if (body.time() != null && !body.time().isBlank()) {
            try {
                time = LocalTime.parse(body.time().trim());
            } catch (DateTimeParseException e) {
                errors.put("time", "Enter a valid time.");
            }
        }

        String location = body.location() == null ? "" : body.location().trim().replaceAll("\\s+", " ");
        if (location.isEmpty()) {
            errors.put("location", "Location is required.");
        } else if (location.length() > 120) {
            errors.put("location", "Location must be 120 characters or fewer.");
        } else {
            try { FieldRules.address("Location", location, true, 120); } catch (org.springframework.web.server.ResponseStatusException e) { errors.put("location", e.getReason()); }
        }

        Integer capacity = body.capacity();
        int batchNumber = batches.current().getBatchNumber();
        long registered = batches.registeredIn(batchNumber);
        if (capacity == null) {
            errors.put("capacity", "Capacity is required.");
        } else if (capacity < 1 || capacity > 100_000) {
            errors.put("capacity", "Capacity must be between 1 and 100,000.");
        } else if (capacity < registered) {
            errors.put("capacity", registered + " households are already registered in this batch, so capacity can't be lower.");
        }

        // Capacity can't be more than the ready bundles, plus the ones this batch already gave out.
        Bundle bundle = bundles.find(body.bundleId());
        if (body.bundleId() == null) {
            errors.put("bundleId", "Choose which relief bundle this batch gives out.");
        } else if (bundle == null) {
            errors.put("bundleId", "That bundle no longer exists. Choose another one.");
        } else if (capacity != null && !errors.containsKey("capacity")) {
            long claimedInBatch = reliefRequestRepository.findAll().stream()
                    .filter(r -> r.batchOrFirst() == batchNumber && "CLAIMED".equalsIgnoreCase(r.getClaimStatus()))
                    .count();
            long canGive = bundle.getAssembledCount() + claimedInBatch;
            if (capacity > canGive) {
                errors.put("capacity", "Only " + bundle.getAssembledCount() + " ready \"" + bundle.getName()
                        + "\" bundles are left" + (claimedInBatch > 0 ? " (" + claimedInBatch + " already given out)" : "")
                        + ", so capacity can be at most " + canGive + ". Assemble more in Inventory > Bundles.");
            }
        }

        if (!errors.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Please fix the highlighted fields.", "errors", errors));
        }
        batches.updateConfig(date, time, location, capacity, body.bundleId());
        enrolment.sync(); // a larger capacity lists more households
        return ResponseEntity.ok(batchView());
    }

    /** Inventory bundles the admin can choose for a batch, with how many are ready. */
    @GetMapping("/bundles")
    public List<ReliefBundleService.BundleOption> bundleOptions() {
        return bundles.options();
    }

    @PostMapping("/batch/activate")
    @PreAuthorize("hasRole('ADMIN')")
    public DistributionView activate() {
        batches.activate();
        enrolment.sync();
        return batchView();
    }

    @PostMapping("/batch/deactivate")
    @PreAuthorize("hasRole('ADMIN')")
    public DistributionView deactivate() {
        batches.deactivate();
        return batchView();
    }

    private List<RequestRow> batchRequests(int batchNumber) {
        Map<Integer, ReliefBatch> batchMap = batches.batchesByNumber();
        // Waiting households keep their live place in the whole queue.
        Map<Long, Integer> placeInLine = new HashMap<>();
        List<ReliefRequest> line = queueOrder.servingOrder();
        for (int i = 0; i < line.size(); i++) {
            placeInLine.put(line.get(i).getId(), i + 1);
        }
        Map<Long, ReliefBundleService.PackageView> packs = new HashMap<>();
        List<RequestRow> rows = new ArrayList<>();
        reliefRequestRepository.findAll().stream()
                .filter(r -> r.batchOrFirst() == batchNumber)
                .sorted(Comparator
                        .comparing((ReliefRequest r) -> placeInLine.getOrDefault(r.getId(), Integer.MAX_VALUE))
                        .thenComparing(ReliefRequest::getSubmittedAt,
                                Comparator.nullsLast(Comparator.<OffsetDateTime>naturalOrder())))
                .forEach(r -> rows.add(toRow(r, placeInLine.get(r.getId()), batchMap, packs)));
        return rows;
    }

    /**
     * Marks a request as CLAIMED and takes one ready bundle from Inventory > Bundles (logged in Inventory > Log).
     * Both happen in one transaction: if no bundle is left, nothing changes and the admin gets a 409 message.
     * Clicking Claim twice takes only one bundle.
     */
    @PostMapping("/requests/{id}/claim")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public ResponseEntity<?> markClaimed(@PathVariable Long id) {
        ReliefRequest request = reliefRequestRepository.findById(id).orElse(null);
        if (request == null) return ResponseEntity.notFound().build();
        if ("CLAIMED".equalsIgnoreCase(request.getClaimStatus())) return ResponseEntity.noContent().build();

        ReliefBatch requestBatch = batches.batchesByNumber().get(request.batchOrFirst());
        try {
            bundles.releaseOne(request, requestBatch, batches.current());
        } catch (ReliefBundleService.ClaimBlockedException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message", e.getMessage()));
        }
        request.setClaimStatus("CLAIMED");
        reliefRequestRepository.save(request);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/requests/{id}/documents/{kind}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MAYOR')")
    public ResponseEntity<Resource> document(@PathVariable Long id, @PathVariable String kind) throws IOException {
        ReliefRequest request = reliefRequestRepository.findById(id).orElse(null);
        if (request == null) return ResponseEntity.notFound().build();

        Path file = storage.resolve(storedNameFor(request, kind));
        if (file == null) return ResponseEntity.notFound().build();

        String name = file.getFileName().toString().toLowerCase(Locale.ROOT);
        MediaType type = name.endsWith(".pdf") ? MediaType.APPLICATION_PDF
                : name.endsWith(".png") ? MediaType.IMAGE_PNG
                : MediaType.IMAGE_JPEG;
        return ResponseEntity.ok()
                .contentType(type)
                .contentLength(Files.size(file))
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline")
                .header(HttpHeaders.CACHE_CONTROL, "private, max-age=300")
                .body(new FileSystemResource(file));
    }

    // ---------------------------------------------------------------- helpers

    private DistributionView batchView() {
        ReliefBatchService.RegistrationStatus status = batches.status();
        Bundle bundle = bundles.find(batches.current().getBundleId());
        return new DistributionView(status.batchNumber(), status.distributionDate(), status.scheduleTime(),
                status.location(), status.capacity(), status.registered(), status.open(), status.full(),
                bundle == null ? null : bundle.getId(),
                bundle == null ? null : bundle.getName(),
                bundle == null ? null : bundle.getAssembledCount());
    }

    private static ServingSlot slot(ReliefRequest r, int queueNumber) {
        return new ServingSlot(queueNumber, r.getDisplayReference(), r.getPriorityLevel());
    }

    private static String storedNameFor(ReliefRequest r, String kind) {
        return switch (kind) {
            case "validId" -> r.getValidIdFile();
            case "pwdId" -> r.getPwdIdFile();
            case "seniorCitizenId" -> r.getSeniorCitizenIdFile();
            case "singleParentId" -> r.getSingleParentIdFile();
            case "pregnancyRecord" -> r.getPregnancyRecordFile();
            default -> null;
        };
    }

    private RequestRow toRow(ReliefRequest r, Integer queueNumber, Map<Integer, ReliefBatch> batchMap,
                             Map<Long, ReliefBundleService.PackageView> packs) {
        ReliefBatchService.Schedule schedule = ReliefBatchService.scheduleFor(r, batchMap);
        List<String> vulnerabilities = new ArrayList<>();
        if (r.isPwd()) vulnerabilities.add("pwd");
        if (r.isSeniorCitizen()) vulnerabilities.add("senior");
        if (r.isSingleParent()) vulnerabilities.add("single-parent");
        if (r.isPregnantOrLactating()) vulnerabilities.add("pregnant");
        if (r.isChildren()) vulnerabilities.add("children");

        List<DocumentView> documents = new ArrayList<>();
        addDocument(documents, r, "pwdId", "PWD ID", r.getPwdIdFile());
        addDocument(documents, r, "seniorCitizenId", "Senior Citizen ID", r.getSeniorCitizenIdFile());
        addDocument(documents, r, "singleParentId", "Solo Parent ID", r.getSingleParentIdFile());
        addDocument(documents, r, "pregnancyRecord", "Medical Record", r.getPregnancyRecordFile());
        addDocument(documents, r, "validId", "Valid ID", r.getValidIdFile());

        ReliefBatch batch = batchMap.get(r.batchOrFirst());
        // Looked up once per bundle, not once per household.
        Long packId = bundles.bundleIdFor(r, batch, null);
        ReliefBundleService.PackageView pack = packId == null ? null : packs.computeIfAbsent(packId, bundles::describe);

        return new RequestRow(
                r.getId(), r.getDisplayReference(), ReliefBatchService.toNameCase(r.getRepresentativeName()),
                ReliefBatchService.toNameCase(r.getFirstName()), r.getMiddleInitial(),
                ReliefBatchService.toNameCase(r.getLastName()), r.batchOrFirst(),
                r.getPriorityLevel(), queueNumber,
                r.getSubmittedAt(), schedule.date(), schedule.time(), schedule.site(), r.getClaimStatus(),
                r.getContactNumber(), r.getAddress(), r.getAge(), r.getHouseholdSize(), vulnerabilities, documents,
                pack == null ? null : pack.name(), pack == null ? null : pack.contents());
    }

    private void addDocument(List<DocumentView> out, ReliefRequest r, String kind, String label, String storedName) {
        Path file = storage.resolve(storedName);
        if (file == null) return;
        long size;
        try {
            size = Files.size(file);
        } catch (IOException e) {
            size = 0;
        }
        out.add(new DocumentView(kind, label, file.getFileName().toString(), size,
                "/admin/relief-queue/requests/" + r.getId() + "/documents/" + kind));
    }
}
