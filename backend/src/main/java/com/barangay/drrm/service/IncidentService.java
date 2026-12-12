package com.barangay.drrm.service;

import com.barangay.drrm.model.Incident;
import com.barangay.drrm.model.UserProfile;
import com.barangay.drrm.repository.IncidentRepository;
import com.barangay.drrm.repository.UserProfileRepository;
import com.barangay.drrm.security.AuthenticatedUser;
import com.barangay.drrm.util.FieldRules;
import com.barangay.drrm.weather.WeatherReport;
import com.barangay.drrm.weather.WeatherService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import javax.sql.DataSource;
import java.io.IOException;
import java.io.InputStream;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.sql.Connection;
import java.sql.Statement;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.Year;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.PriorityQueue;
import java.util.Set;
import java.util.UUID;

@Service
public class IncidentService {

    private static final Logger log = LoggerFactory.getLogger(IncidentService.class);

    public static final long MAX_EVIDENCE_SIZE_BYTES = 50L * 1024L * 1024L; // 50MB
    public static final String BDRRMC_HOTLINE = "0920-555-0102";

    private static final Set<String> VALID_CATEGORIES = Set.of(
            "FIRE", "CRIME", "MEDICAL", "RESCUE", "UTILITY", "OTHER", "FLOODING", "LANDSLIDE", "ROAD_BLOCKAGE");

    private static final Set<String> VALID_PRIORITIES = Set.of(
            "CRITICAL", "HIGH", "MEDIUM", "LOW");

    private static final Set<String> VALID_STATUSES = Set.of(
            "PENDING", "VERIFIED", "DISPATCHED", "IN_PROGRESS", "RESOLVED", "CLOSED", "DUPLICATE", "REJECTED");

    private static final Set<String> TERMINAL_STATUSES = Set.of(
            "RESOLVED", "CLOSED", "DUPLICATE", "REJECTED");

    private static final Set<String> ALLOWED_EXTENSIONS = Set.of(
            ".jpg", ".jpeg", ".png", ".mp4", ".mov");

    private static final Set<String> ALLOWED_CONTENT_TYPES = Set.of(
            "image/jpeg", "image/jpg", "image/png", "video/mp4", "video/quicktime", "application/octet-stream");

    private static final List<String> QUICK_HAZARD_TAGS = List.of(
            "Trapped Individuals",
            "Blocked Road",
            "Downed Power Line",
            "Rising Flood Water",
            "Active fire/smoke");

    private static final List<String> SUFFIX_OPTIONS = List.of(
            "None", "Jr.", "Sr.", "II", "III", "IV");

    private static final List<String> AFFILIATION_OPTIONS = List.of(
            "Barangay Resident", "Barangay Official", "Barangay Tanod", "Responder", "Passerby");

    private static final List<String> PUROK_OPTIONS = List.of(
            "Purok 1", "Purok 2", "Purok 3");

    private static final List<String> RESPONSE_UNIT_OPTIONS = List.of(
            "BDRRMC Rescue Team Alpha",
            "BDRRMC Rescue Team Bravo",
            "Barangay Tanod Patrol 1",
            "BFP Fire Response Unit",
            "Barangay Health / Medical Desk",
            "ALECO / Utility Liaison Crew");

    private static final Map<String, List<String>> HAZARD_TAGS_BY_CATEGORY = buildHazardTagsByCategory();
    private static final Map<String, List<SubCategoryInfo>> SUB_CATEGORIES_BY_CATEGORY = buildSubCategoriesByCategory();

    private static final List<SuggestedHotlineInfo> SUGGESTED_HOTLINES = List.of(
            new SuggestedHotlineInfo(
                    "national",
                    "National Emergency Hotline",
                    "911",
                    "Applicable for all life-threatening emergencies, urgent medical crises, and multi-agency rescues."),
            new SuggestedHotlineInfo(
                    "drrmo",
                    "Legazpi City DRRMO / Rescue",
                    "0920-555-0102 / (052) 480-1234",
                    "Applicable for typhoons, flooding, landslides, earthquakes, and search-and-rescue operations."),
            new SuggestedHotlineInfo(
                    "pnp",
                    "Legazpi City Police (PNP)",
                    "(052) 480-2222 / 0998-598-5952",
                    "Applicable for crimes in progress, physical threats, theft, disturbances, and traffic accidents."),
            new SuggestedHotlineInfo(
                    "bfp",
                    "Bureau of Fire Protection (BFP)",
                    "(052) 480-3333 / 0917-123-4567",
                    "Applicable for structural fires, grass/brush fires, gas leaks, and hazardous chemical spills."),
            new SuggestedHotlineInfo(
                    "barangay",
                    "Barangay Action Desk (Direct Line)",
                    "(052) 481-0005",
                    "Applicable for neighborhood disputes, clogged drainage, downed branches, streetlights, and local barangay assistance."));

    private final IncidentRepository incidentRepository;
    private final UserProfileRepository userProfileRepository;
    private final DataSource dataSource;
    private final WeatherService weatherService;
    private final Path uploadRoot;

    public IncidentService(
            IncidentRepository incidentRepository,
            String uploadDir) {
        this(incidentRepository, null, null, (WeatherService) null, uploadDir);
    }

    IncidentService(
            IncidentRepository incidentRepository,
            WeatherService weatherService,
            String uploadDir) {
        this(incidentRepository, null, null, weatherService, uploadDir);
    }

    @Autowired
    public IncidentService(
            IncidentRepository incidentRepository,
            UserProfileRepository userProfileRepository,
            DataSource dataSource,
            ObjectProvider<WeatherService> weatherServiceProvider,
            @Value("${drrm.uploads.dir:uploads/incidents}") String uploadDir) {
        this(
                incidentRepository,
                userProfileRepository,
                dataSource,
                weatherServiceProvider != null ? weatherServiceProvider.getIfAvailable() : null,
                uploadDir);
    }

    private IncidentService(
            IncidentRepository incidentRepository,
            UserProfileRepository userProfileRepository,
            DataSource dataSource,
            WeatherService weatherService,
            String uploadDir) {
        this.incidentRepository = incidentRepository;
        this.userProfileRepository = userProfileRepository;
        this.dataSource = dataSource;
        this.weatherService = weatherService;
        this.uploadRoot = Path.of(uploadDir).toAbsolutePath().normalize();
    }

    @EventListener(ApplicationReadyEvent.class)
    public void syncLegacyCheckConstraints() {
        if (dataSource == null) {
            return;
        }
        try (Connection conn = dataSource.getConnection(); Statement stmt = conn.createStatement()) {
            stmt.execute("ALTER TABLE incidents DROP CONSTRAINT IF EXISTS incidents_category_check");
            stmt.execute("ALTER TABLE incidents DROP CONSTRAINT IF EXISTS incidents_status_check");
            // PostgreSQL only: H2 rejects every insert once the connection that added a CHECK is closed.
            if ("PostgreSQL".equalsIgnoreCase(conn.getMetaData().getDatabaseProductName())) {
                stmt.execute(
                        "ALTER TABLE incidents ADD CONSTRAINT incidents_category_check CHECK (category IN ('FIRE','CRIME','MEDICAL','RESCUE','UTILITY','OTHER','FLOODING','LANDSLIDE','ROAD_BLOCKAGE'))");
                stmt.execute(
                        "ALTER TABLE incidents ADD CONSTRAINT incidents_status_check CHECK (status IN ('PENDING','VERIFIED','DISPATCHED','IN_PROGRESS','RESOLVED','CLOSED','DUPLICATE','REJECTED'))");
            }
            for (String legacyCol : List.of("original_name", "size_bytes", "stored_name")) {
                try {
                    stmt.execute("ALTER TABLE incident_evidence ALTER COLUMN " + legacyCol + " DROP NOT NULL");
                } catch (Exception ignored) {
                    // Column does not exist on fresh schemas
                }
            }
        } catch (Exception e) {
            log.warn("Could not update incidents check constraints: {}", e.getMessage());
        }
    }

    @Transactional
    public IncidentResponse createIncident(CreateIncidentRequest request, List<MultipartFile> files) {
        return createIncident(request, files, null);
    }

    @Transactional
    public IncidentResponse createIncident(CreateIncidentRequest request, List<MultipartFile> files, UUID userId) {
        return createIncidentInternal(request, files, userId, false);
    }

    private IncidentResponse createIncidentInternal(
            CreateIncidentRequest request,
            List<MultipartFile> files,
            UUID userId,
            boolean isSos) {
        if (request == null) {
            throw new IncidentValidationException("Incident report payload is required.");
        }
        FieldRules.personName("First name", request.reporterFirstName(), false, 60);
        FieldRules.personName("Middle name", request.reporterMiddleName(), false, 60);
        FieldRules.personName("Last name", request.reporterLastName(), false, 60);
        FieldRules.address("Street / landmark", request.streetLandmark(), false, 200);
        FieldRules.freeText("Description", request.description(), false, 2000);
        FieldRules.freeText("Visible hazards", request.visibleHazards(), false, 300);
        if (request.estimatedAffectedPeople() != null) FieldRules.wholeNumber("People affected", request.estimatedAffectedPeople(), 0, 100_000);

        UserProfile owner = (userId != null && userProfileRepository != null)
                ? userProfileRepository.findById(userId).orElse(null)
                : null;

        String category = isSos && trimToNull(request.category()) == null
                ? "RESCUE"
                : normalizeCategory(request.category());
        TriageResolution triage = isSos
                ? new TriageResolution("CRITICAL", trimToNull(request.subCategory()))
                : resolveTriage(category, request.subCategory(), request.customIssue(),
                        request.priority(), request.severityScore());
        String priority = triage.priority();
        int severityScore = severityForPriority(priority);
        String slaTarget = slaForPriority(priority);

        String description = trimToNull(request.description());
        if (description == null) {
            throw new IncidentValidationException("Incident description is required.");
        }

        String fallbackLoc = trimToNull(request.locationText());
        if (fallbackLoc == null && owner != null) {
            fallbackLoc = trimToNull(owner.getAddress());
        }
        LocationParts locationParts = resolveLocationParts(request.purok(), request.streetLandmark(), fallbackLoc);
        Double latitude = request.latitude();
        Double longitude = request.longitude();
        if (!isSos && locationParts.locationText() == null && (latitude == null || longitude == null)) {
            throw new IncidentValidationException("Provide either a Purok/landmark location or GPS coordinates.");
        }

        ReporterNameParts nameParts;
        String normalizedContact;
        if (isSos) {
            String sosName = trimToNull(request.reporterName());
            if (sosName == null && owner != null) {
                sosName = trimToNull(owner.getFullName());
            }
            nameParts = new ReporterNameParts(
                    sosName != null ? sosName : "SOS Caller",
                    owner != null ? owner.getFirstName() : null,
                    owner != null ? owner.getMiddleName() : null,
                    owner != null ? owner.getLastName() : null,
                    null);
            String sosContact = trimToNull(request.reporterContact());
            if (sosContact == null && owner != null) {
                sosContact = trimToNull(owner.getContactNumber());
            }
            normalizedContact = sosContact != null ? sosContact : "N/A";
        } else {
            boolean hasRequestName = trimToNull(request.reporterName()) != null
                    || trimToNull(request.reporterFirstName()) != null
                    || trimToNull(request.reporterLastName()) != null;
            if (!hasRequestName && owner != null && trimToNull(owner.getFullName()) != null) {
                nameParts = new ReporterNameParts(
                        owner.getFullName().trim(),
                        owner.getFirstName(),
                        owner.getMiddleName(),
                        owner.getLastName(),
                        null);
            } else {
                nameParts = resolveReporterName(request);
            }
            String contactInput = trimToNull(request.reporterContact());
            if (contactInput == null && owner != null) {
                contactInput = trimToNull(owner.getContactNumber());
            }
            normalizedContact = normalizeAndValidateContact(contactInput);
        }

        OffsetDateTime now = OffsetDateTime.now();
        Incident incident = new Incident();
        incident.setUser(owner);
        incident.setCategory(category);
        incident.setSubCategory(triage.resolvedSubCategory());
        incident.setPriority(priority);
        incident.setSeverityScore(severityScore);
        incident.setSlaTarget(slaTarget);
        incident.setDescription(description);
        incident.setVisibleHazards(trimToNull(request.visibleHazards()));
        incident.setEstimatedAffectedPeople(request.estimatedAffectedPeople());
        incident.setReporterName(nameParts.fullName());
        incident.setReporterFirstName(nameParts.firstName());
        incident.setReporterMiddleName(nameParts.middleName());
        incident.setReporterLastName(nameParts.lastName());
        incident.setReporterSuffix(nameParts.suffix());
        incident.setReporterAffiliation(trimToNull(request.reporterAffiliation()));
        incident.setReporterContact(normalizedContact);
        incident.setKeepConfidential(Boolean.TRUE.equals(request.keepConfidential()));
        incident.setStatus("PENDING");
        incident.setLatitude(latitude != null ? latitude : 13.1391);
        incident.setLongitude(longitude != null ? longitude : 123.7438);
        incident.setGpsAccuracyMeters(request.gpsAccuracyMeters());
        incident.setPurok(locationParts.purok());
        incident.setStreetLandmark(locationParts.streetLandmark());
        incident.setLocationText(locationParts.locationText() != null
                ? locationParts.locationText()
                : formatCoordinateFallback(incident.getLatitude(), incident.getLongitude()));
        incident.setObservedAt(request.observedAt() != null ? request.observedAt() : now);

        boolean authoritiesNotified = Boolean.TRUE.equals(request.authoritiesNotified());
        incident.setAuthoritiesNotified(authoritiesNotified);
        String detail = trimToNull(request.authoritiesNotifiedDetail());
        if (detail == null) {
            detail = authoritiesNotified ? "Yes (Police / 911 / BFP)" : "No (Handled by Barangay Desk)";
        }
        incident.setAuthoritiesNotifiedDetail(detail);
        incident.setIsSos(isSos);
        incident.setReportedAt(now);
        incident.setUpdatedAt(now);

        attachWeatherSnapshot(incident, request.linkWeather());

        if (request.hazardTags() != null && !request.hazardTags().isEmpty()) {
            List<String> cleanTags = request.hazardTags().stream()
                    .filter(Objects::nonNull)
                    .map(String::trim)
                    .filter(s -> !s.isEmpty())
                    .distinct()
                    .toList();
            incident.setHazardTags(new ArrayList<>(cleanTags));
        }

        Incident saved = incidentRepository.saveAndFlush(incident);
        String referenceNumber = generateUniqueReferenceNumber(saved.getId(), now.getYear());
        String queueingNumber = generateQueueingNumber(priority, saved.getId());
        saved.setReferenceNumber(referenceNumber);
        saved.setQueueingNumber(queueingNumber);

        String actor = Boolean.TRUE.equals(saved.getKeepConfidential()) ? "Confidential Reporter"
                : saved.getReporterName();
        String initialNote = "Incident report submitted to Barangay DRRM Triage Queue (" + slaTarget + ").";
        saved.addTimelineEntry("PENDING", "REPORT_SUBMITTED", initialNote, actor);

        if (files != null && !files.isEmpty()) {
            storeEvidenceFiles(saved, files, actor);
        }

        saved = incidentRepository.save(saved);
        return toResponse(saved, true);
    }

    @Transactional
    public IncidentResponse createSosIncident(SosIncidentRequest request) {
        return createSosIncident(request, null);
    }

    @Transactional
    public IncidentResponse createSosIncident(SosIncidentRequest request, UUID userId) {
        CreateIncidentRequest createRequest = new CreateIncidentRequest(
                request != null && trimToNull(request.category()) != null ? request.category() : "RESCUE",
                "CRITICAL",
                4,
                request != null && trimToNull(request.description()) != null
                        ? request.description()
                        : "SOS Emergency Alert: Immediate barangay assistance requested.",
                request != null ? request.visibleHazards() : null,
                request != null ? request.estimatedAffectedPeople() : null,
                request != null ? request.reporterName() : null,
                null,
                null,
                null,
                null,
                request != null ? request.reporterAffiliation() : "Resident",
                request != null ? request.reporterContact() : null,
                request != null && Boolean.TRUE.equals(request.keepConfidential()),
                request != null ? request.latitude() : null,
                request != null ? request.longitude() : null,
                request != null ? request.gpsAccuracyMeters() : null,
                null,
                null,
                request != null ? request.locationText() : null,
                OffsetDateTime.now(),
                request != null && Boolean.TRUE.equals(request.authoritiesNotified()),
                null,
                List.of(),
                null,
                null,
                Boolean.TRUE);
        return createIncidentInternal(createRequest, List.of(), userId, true);
    }

    @Transactional(readOnly = true)
    public List<IncidentResponse> getIncidentsForUser(UUID userId) {
        return incidentRepository.findByUserIdOrderByReportedAtDesc(userId).stream()
                .map(incident -> toResponse(incident, true))
                .toList();
    }
    @Transactional(readOnly = true)
    public List<IncidentResponse> getIncidents(String scope, String status, String category, String priority,
            String query, String view) {
        return getIncidents(scope, status, category, priority, query, view, null);
    }

    /** ownerId limits the list to one resident's reports; null lists everyone's. */
    @Transactional(readOnly = true)
    public List<IncidentResponse> getIncidents(String scope, String status, String category, String priority,
            String query, String view, UUID ownerId) {
        boolean includePrivate = "admin".equalsIgnoreCase(view);

        Specification<Incident> spec = Specification.where((root, q, cb) -> cb.conjunction());

        if (ownerId != null) {
            spec = spec.and((root, q, cb) -> cb.equal(root.get("user").get("id"), ownerId));
        }

        if (status != null && !status.isBlank()) {
            String normalizedStatus = normalizeStatus(status);
            spec = spec.and((root, q, cb) -> cb.equal(cb.upper(root.get("status")), normalizedStatus));
        } else if (scope != null && !scope.isBlank()) {
            String normalizedScope = scope.trim().toUpperCase(Locale.ROOT);
            if ("ACTIVE".equals(normalizedScope)) {
                spec = spec.and((root, q, cb) -> cb.not(cb.upper(root.get("status")).in(TERMINAL_STATUSES)));
            } else if ("RESOLVED".equals(normalizedScope)) {
                spec = spec.and((root, q, cb) -> cb.upper(root.get("status")).in(Set.of("RESOLVED", "CLOSED")));
            } else if (!"ALL".equals(normalizedScope)) {
                throw new IncidentValidationException(
                        "Invalid scope '" + scope + "'. Expected ACTIVE, RESOLVED, or ALL.");
            }
        }

        if (category != null && !category.isBlank()) {
            String normalizedCat = normalizeCategory(category);
            spec = spec.and((root, q, cb) -> cb.equal(cb.upper(root.get("category")), normalizedCat));
        }

        if (priority != null && !priority.isBlank()) {
            String normalizedPriority = resolvePriority(priority, null);
            spec = spec.and((root, q, cb) -> cb.equal(cb.upper(root.get("priority")), normalizedPriority));
        }

        if (query != null && !query.isBlank()) {
            String likePattern = "%" + query.trim().toLowerCase(Locale.ROOT) + "%";
            spec = spec.and((root, q, cb) -> cb.or(
                    cb.like(cb.lower(cb.coalesce(root.get("referenceNumber"), "")), likePattern),
                    cb.like(cb.lower(cb.coalesce(root.get("queueingNumber"), "")), likePattern),
                    cb.like(cb.lower(cb.coalesce(root.get("purok"), "")), likePattern),
                    cb.like(cb.lower(cb.coalesce(root.get("streetLandmark"), "")), likePattern),
                    cb.like(cb.lower(cb.coalesce(root.get("locationText"), "")), likePattern),
                    cb.like(cb.lower(cb.coalesce(root.get("subCategory"), "")), likePattern),
                    cb.like(cb.lower(cb.coalesce(root.get("description"), "")), likePattern)));
        }

        List<Incident> results = incidentRepository.findAll(spec, Sort.by(Sort.Direction.DESC, "reportedAt"));
        return results.stream().map(incident -> toResponse(incident, includePrivate)).toList();
    }

    @Transactional(readOnly = true)
    public List<IncidentResponse> getTriageQueue() {
        List<Incident> all = incidentRepository.findAll();
        Comparator<Incident> triageComparator = (a, b) -> {
            boolean aTerminal = isTerminalStatus(a.getStatus());
            boolean bTerminal = isTerminalStatus(b.getStatus());
            if (aTerminal != bTerminal) {
                return aTerminal ? 1 : -1;
            }
            int sevCompare = Integer.compare(
                    b.getSeverityScore() != null ? b.getSeverityScore() : 0,
                    a.getSeverityScore() != null ? a.getSeverityScore() : 0);
            if (sevCompare != 0) {
                return sevCompare;
            }
            OffsetDateTime aTime = a.getReportedAt() != null ? a.getReportedAt() : OffsetDateTime.MIN;
            OffsetDateTime bTime = b.getReportedAt() != null ? b.getReportedAt() : OffsetDateTime.MIN;
            return aTerminal ? bTime.compareTo(aTime) : aTime.compareTo(bTime);
        };

        PriorityQueue<Incident> triageHeap = new PriorityQueue<>(Math.max(1, all.size()), triageComparator);
        triageHeap.addAll(all);

        List<IncidentResponse> ordered = new ArrayList<>(all.size());
        while (!triageHeap.isEmpty()) {
            ordered.add(toResponse(triageHeap.poll(), true));
        }
        return ordered;
    }

    @Transactional(readOnly = true)
    public IncidentResponse getIncident(String identifier, String view) {
        return toResponse(findByIdentifier(identifier), "admin".equalsIgnoreCase(view));
    }

    @Transactional(readOnly = true)
    public IncidentResponse getIncident(String identifier, String view, UUID requesterId, boolean isAdmin) {
        Incident incident = findByIdentifier(identifier);
        boolean isOwner = requesterId != null && incident.getUser() != null && requesterId.equals(incident.getUser().getId());
        // Ticket numbers are sequential, so anyone else gets "not found" instead of another resident's report.
        if (!isAdmin && !isOwner) {
            throw new IncidentNotFoundException("Incident not found: " + identifier);
        }
        return toResponse(incident, true);
    }

    @Transactional(readOnly = true)
    public IncidentSummaryResponse getSummary() {
        List<Incident> all = incidentRepository.findAll();
        long total = all.size();
        long active = all.stream().filter(i -> !isTerminalStatus(i.getStatus())).count();
        long resolved = all.stream().filter(i -> isTerminalStatus(i.getStatus())).count();

        Map<String, Long> byCategory = new LinkedHashMap<>();
        for (String cat : List.of("FIRE", "CRIME", "MEDICAL", "RESCUE", "UTILITY", "OTHER")) {
            byCategory.put(cat, 0L);
        }
        Map<String, Long> byPriority = new LinkedHashMap<>();
        for (String prio : List.of("CRITICAL", "HIGH", "MEDIUM", "LOW")) {
            byPriority.put(prio, 0L);
        }
        Map<String, Long> byStatus = new LinkedHashMap<>();
        for (String st : List.of("PENDING", "VERIFIED", "DISPATCHED", "IN_PROGRESS", "RESOLVED", "CLOSED", "DUPLICATE",
                "REJECTED")) {
            byStatus.put(st, 0L);
        }

        for (Incident inc : all) {
            String cat = inc.getCategory() != null ? inc.getCategory().toUpperCase(Locale.ROOT) : "OTHER";
            byCategory.merge(cat, 1L, Long::sum);

            String prio = inc.getPriority() != null
                    ? inc.getPriority().toUpperCase(Locale.ROOT)
                    : priorityFromSeverity(inc.getSeverityScore());
            byPriority.merge(prio, 1L, Long::sum);

            String st = inc.getStatus() != null ? inc.getStatus().toUpperCase(Locale.ROOT) : "PENDING";
            byStatus.merge(st, 1L, Long::sum);
        }

        return new IncidentSummaryResponse(total, active, resolved, byCategory, byPriority, byStatus);
    }

    @Transactional
    public IncidentResponse updateIncidentStatus(String identifier, UpdateIncidentStatusRequest request) {
        if (request == null) {
            throw new IncidentValidationException("Status update payload is required.");
        }
        Incident incident = findByIdentifier(identifier);

        String newStatus = trimToNull(request.status()) != null
                ? normalizeStatus(request.status())
                : incident.getStatus();
        String previousStatus = incident.getStatus();

        incident.setStatus(newStatus);
        if (request.assignedResponseUnit() != null) {
            incident.setAssignedResponseUnit(trimToNull(request.assignedResponseUnit()));
        }
        if (request.dispatchUpdate() != null) {
            incident.setDispatchUpdate(trimToNull(request.dispatchUpdate()));
        }
        if (request.adminNotes() != null) {
            incident.setAdminNotes(trimToNull(request.adminNotes()));
        }

        String requestedOfficer = trimToNull(request.assignedOfficerName());
        String requestedActor = trimToNull(request.actor());
        String officerInCharge = requestedOfficer != null
                ? requestedOfficer
                : (requestedActor != null
                        ? requestedActor
                        : (trimToNull(incident.getAssignedOfficerName()) != null
                                ? incident.getAssignedOfficerName()
                                : "Barangay Action Center"));
        if (requestedOfficer != null || requestedActor != null) {
            incident.setAssignedOfficerName(officerInCharge);
        }

        if (Boolean.TRUE.equals(request.linkWeather())) {
            attachWeatherSnapshot(incident, true);
        }

        String note = trimToNull(request.note());
        if (note == null) {
            if (!newStatus.equals(previousStatus)) {
                note = "Status updated from " + previousStatus + " to " + newStatus + ".";
            } else if (trimToNull(request.dispatchUpdate()) != null) {
                note = "Dispatch update: " + request.dispatchUpdate().trim();
            } else {
                note = "Incident record updated by dispatcher.";
            }
        }
        String eventType = !newStatus.equals(previousStatus) ? "STATUS_CHANGED" : "DISPATCH_UPDATED";
        incident.addTimelineEntry(newStatus, eventType, note, officerInCharge);

        Incident saved = incidentRepository.save(incident);
        return toResponse(saved, true);
    }

    @Transactional
    public IncidentResponse addFollowUp(String identifier, FollowUpRequest request) {
        return addFollowUp(identifier, request, null);
    }

    @Transactional
    public IncidentResponse addFollowUp(String identifier, FollowUpRequest request, AuthenticatedUser caller) {
        if (request == null || trimToNull(request.message()) == null) {
            throw new IncidentValidationException("Follow-up message is required.");
        }
        Incident incident = findByIdentifier(identifier);
        assertCanMutateOwnedIncident(incident, caller);

        if (request.estimatedAffectedPeople() != null) {
            incident.setEstimatedAffectedPeople(request.estimatedAffectedPeople());
        }
        if (trimToNull(request.visibleHazards()) != null) {
            incident.setVisibleHazards(request.visibleHazards().trim());
        }

        String actor = trimToNull(request.reporterName());
        if (actor == null) {
            actor = Boolean.TRUE.equals(incident.getKeepConfidential())
                    ? "Confidential Reporter"
                    : (incident.getReporterName() != null ? incident.getReporterName() : "Reporter");
        }

        incident.addTimelineEntry(incident.getStatus(), "FOLLOW_UP", request.message().trim(), actor);
        Incident saved = incidentRepository.save(incident);
        return toResponse(saved, false);
    }

    @Transactional
    public IncidentResponse uploadEvidence(String identifier, List<MultipartFile> files) {
        return uploadEvidence(identifier, files, null);
    }

    @Transactional
    public IncidentResponse uploadEvidence(String identifier, List<MultipartFile> files, AuthenticatedUser caller) {
        if (files == null || files.isEmpty() || files.stream().allMatch(MultipartFile::isEmpty)) {
            throw new IncidentValidationException("At least one photo or video file (JPG, PNG, MP4, MOV) is required.");
        }
        Incident incident = findByIdentifier(identifier);
        assertCanMutateOwnedIncident(incident, caller);
        String actor = Boolean.TRUE.equals(incident.getKeepConfidential())
                ? "Confidential Reporter"
                : (incident.getReporterName() != null ? incident.getReporterName() : "Reporter");

        storeEvidenceFiles(incident, files, actor);
        Incident saved = incidentRepository.save(incident);
        return toResponse(saved, false);
    }

    private static void assertCanMutateOwnedIncident(Incident incident, AuthenticatedUser caller) {
        if (incident.getUser() == null) {
            return;
        }
        if (caller == null || (!caller.isAdmin() && !caller.userId().equals(incident.getUser().getId()))) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Only the reporting resident or an admin can update this incident.");
        }
    }

    @Transactional(readOnly = true)
    public EvidenceDownload loadEvidenceFile(String identifier, String attachmentId) {
        Incident incident = findByIdentifier(identifier);
        Incident.EvidenceAttachment attachment = incident.getEvidenceFiles().stream()
                .filter(e -> e.getAttachmentId().equals(attachmentId))
                .findFirst()
                .orElseThrow(() -> new IncidentNotFoundException("Evidence attachment not found: " + attachmentId));

        Path filePath = resolveStoredEvidence(attachment.getStoragePath());
        if (!filePath.startsWith(uploadRoot) || !Files.isRegularFile(filePath)) {
            throw new IncidentNotFoundException("Evidence file is unavailable on disk: " + attachment.getFileName());
        }

        try {
            Resource resource = new UrlResource(filePath.toUri());
            if (!resource.exists() || !resource.isReadable()) {
                throw new IncidentNotFoundException("Evidence file cannot be read: " + attachment.getFileName());
            }
            return new EvidenceDownload(resource, attachment.getFileName(), attachment.getContentType());
        } catch (MalformedURLException e) {
            throw new IncidentNotFoundException("Invalid evidence file location.");
        }
    }

    /**
     * Stored evidence path under the uploads folder. Older rows hold the full path from whichever machine
     * saved them (e.g. a Windows dev laptop), so for those only the last "folder/file" part is kept.
     */
    Path resolveStoredEvidence(String storedPath) {
        if (storedPath == null || storedPath.isBlank()) {
            throw new IncidentNotFoundException("Evidence file path is missing.");
        }
        Path stored = Path.of(storedPath.replace('\\', '/'));
        if (stored.isAbsolute() || storedPath.contains(":") || storedPath.startsWith("/")) {
            int n = stored.getNameCount();
            stored = n >= 2 ? stored.subpath(n - 2, n) : stored.getFileName();
        }
        return uploadRoot.resolve(stored).normalize();
    }

    @Transactional
    public void deleteIncident(String identifier) {
        Incident incident = findByIdentifier(identifier);
        incidentRepository.delete(incident);
    }

    public IncidentMetadataResponse getIncidentMetadata() {
        return new IncidentMetadataResponse(
                List.of("FIRE", "CRIME", "MEDICAL", "RESCUE", "UTILITY", "OTHER"),
                List.of(
                        new PriorityInfo("CRITICAL", "CRITICAL (Priority 1)", "Life-threatening emergency",
                                "SLA: < 5 mins dispatch"),
                        new PriorityInfo("HIGH", "HIGH (Priority 2)", "Urgent hazard / active risk",
                                "SLA: < 15 mins dispatch"),
                        new PriorityInfo("MEDIUM", "MEDIUM (Priority 3)", "Needs timely attention",
                                "SLA: < 1 hour dispatch"),
                        new PriorityInfo("LOW", "LOW (Priority 4)", "Minor / routine maintenance",
                                "SLA: < Same Day Dispatch")),
                QUICK_HAZARD_TAGS,
                BDRRMC_HOTLINE,
                SUGGESTED_HOTLINES,
                SUFFIX_OPTIONS,
                AFFILIATION_OPTIONS,
                PUROK_OPTIONS,
                RESPONSE_UNIT_OPTIONS,
                HAZARD_TAGS_BY_CATEGORY,
                SUB_CATEGORIES_BY_CATEGORY);
    }

    private Incident findByIdentifier(String identifier) {
        String clean = trimToNull(identifier);
        if (clean == null) {
            throw new IncidentValidationException("Incident identifier is required.");
        }
        if (clean.chars().allMatch(Character::isDigit)) {
            try {
                long id = Long.parseLong(clean);
                return incidentRepository.findById(id)
                        .orElseThrow(() -> new IncidentNotFoundException("Incident not found with ID: " + clean));
            } catch (NumberFormatException ignored) {
                // Fall through to reference lookup
            }
        }
        return incidentRepository.findByReferenceNumberIgnoreCase(clean)
                .or(() -> incidentRepository.findByQueueingNumberIgnoreCase(clean))
                .orElseThrow(() -> new IncidentNotFoundException("Incident not found: " + clean));
    }

    private void storeEvidenceFiles(Incident incident, List<MultipartFile> files, String actor) {
        String folderKey = incident.getReferenceNumber() != null
                ? incident.getReferenceNumber()
                : "INC-" + incident.getId();
        Path targetDir = uploadRoot.resolve(folderKey).normalize();
        if (!targetDir.startsWith(uploadRoot)) {
            throw new IncidentValidationException("Invalid storage folder.");
        }

        try {
            Files.createDirectories(targetDir);
        } catch (IOException e) {
            throw new IllegalStateException("Failed to create upload directory for incident evidence.", e);
        }

        int uploadedCount = 0;
        for (MultipartFile file : files) {
            if (file == null || file.isEmpty()) {
                continue;
            }
            if (file.getSize() > MAX_EVIDENCE_SIZE_BYTES) {
                throw new IncidentValidationException(
                        "Evidence file '" + file.getOriginalFilename() + "' exceeds 50MB limit.");
            }

            String originalName = sanitizeFilename(file.getOriginalFilename());
            String extension = extractExtension(originalName);
            if (!ALLOWED_EXTENSIONS.contains(extension)) {
                throw new IncidentValidationException(
                        "Unsupported file format '" + originalName + "'. Allowed formats: JPG, PNG, MP4, MOV.");
            }

            String contentType = file.getContentType() != null
                    ? file.getContentType().toLowerCase(Locale.ROOT)
                    : inferContentType(extension);
            if (!ALLOWED_CONTENT_TYPES.contains(contentType)) {
                throw new IncidentValidationException("Unsupported media type: " + contentType);
            }
            if ("application/octet-stream".equals(contentType)) {
                contentType = inferContentType(extension);
            }

            String attachmentId = UUID.randomUUID().toString();
            Path destFile = targetDir.resolve(attachmentId + "-" + originalName).normalize();
            if (!destFile.startsWith(targetDir)) {
                throw new IncidentValidationException("Invalid evidence filename.");
            }

            try (InputStream in = file.getInputStream()) {
                Files.copy(in, destFile, StandardCopyOption.REPLACE_EXISTING);
            } catch (IOException e) {
                throw new IllegalStateException("Failed to store evidence file: " + originalName, e);
            }

            incident.addEvidenceAttachment(new Incident.EvidenceAttachment(
                    attachmentId,
                    originalName,
                    contentType,
                    file.getSize(),
                    destFile.toString(),
                    OffsetDateTime.now()));
            uploadedCount++;
        }

        if (uploadedCount > 0) {
            incident.addTimelineEntry(
                    incident.getStatus(),
                    "EVIDENCE_UPLOADED",
                    uploadedCount + " evidence file(s) attached.",
                    actor);
        }
    }

    private IncidentResponse toResponse(Incident incident, boolean includePrivate) {
        String prio = incident.getPriority() != null
                ? incident.getPriority()
                : priorityFromSeverity(incident.getSeverityScore());
        String sla = incident.getSlaTarget() != null ? incident.getSlaTarget() : slaForPriority(prio);

        boolean confidential = Boolean.TRUE.equals(incident.getKeepConfidential());
        String displayName = (confidential && !includePrivate) ? "Confidential Reporter" : incident.getReporterName();
        String displayFirstName = (confidential && !includePrivate) ? null : incident.getReporterFirstName();
        String displayMiddleName = (confidential && !includePrivate) ? null : incident.getReporterMiddleName();
        String displayLastName = (confidential && !includePrivate) ? null : incident.getReporterLastName();
        String displaySuffix = (confidential && !includePrivate) ? null : incident.getReporterSuffix();
        String displayAffiliation = (confidential && !includePrivate) ? null : incident.getReporterAffiliation();
        // Never expose raw reporter contact numbers on public/unprivileged responses.
        String displayContact = includePrivate ? incident.getReporterContact() : null;

        String ref = incident.getReferenceNumber() != null
                ? incident.getReferenceNumber()
                : "INC-" + incident.getId();

        List<EvidenceDto> evidence = incident.getEvidenceFiles().stream()
                .map(att -> new EvidenceDto(
                        att.getAttachmentId(),
                        att.getFileName(),
                        att.getContentType(),
                        att.getFileSizeBytes(),
                        "/api/incidents/" + ref + "/evidence/" + att.getAttachmentId(),
                        att.getUploadedAt()))
                .toList();

        List<TimelineDto> timeline = incident.getTimeline().stream()
                .map(entry -> new TimelineDto(
                        entry.getStatus(),
                        entry.getEventType(),
                        entry.getNote(),
                        entry.getActor(),
                        entry.getCreatedAt()))
                .toList();

        EmergencyGuidanceDto guidance = buildEmergencyGuidance(incident.getCategory(), prio);
        WeatherLinkDto weatherDetails = buildWeatherDto(incident);

        return new IncidentResponse(
                incident.getId(),
                ref,
                incident.getQueueingNumber(),
                incident.getCategory(),
                prio,
                incident.getSeverityScore(),
                sla,
                incident.getStatus(),
                !isTerminalStatus(incident.getStatus()),
                incident.getDescription(),
                incident.getVisibleHazards(),
                incident.getEstimatedAffectedPeople(),
                List.copyOf(incident.getHazardTags()),
                displayName,
                displayFirstName,
                displayMiddleName,
                displayLastName,
                displaySuffix,
                displayAffiliation,
                displayContact,
                confidential,
                incident.getLatitude(),
                incident.getLongitude(),
                incident.getGpsAccuracyMeters(),
                incident.getPurok(),
                incident.getStreetLandmark(),
                incident.getLocationText(),
                incident.getObservedAt(),
                Boolean.TRUE.equals(incident.getAuthoritiesNotified()),
                incident.getAuthoritiesNotifiedDetail(),
                incident.getAssignedResponseUnit(),
                incident.getAssignedOfficerName(),
                incident.getDispatchUpdate(),
                includePrivate ? incident.getAdminNotes() : null,
                incident.getReportedAt(),
                incident.getUpdatedAt(),
                evidence,
                timeline,
                guidance,
                incident.getSubCategory(),
                Boolean.TRUE.equals(incident.getWeatherLinked()),
                incident.getWeatherSummary(),
                weatherDetails);
    }

    private EmergencyGuidanceDto buildEmergencyGuidance(String category, String priority) {
        if (!"CRITICAL".equalsIgnoreCase(priority)) {
            return new EmergencyGuidanceDto(false, "NONE", null, null, List.of());
        }
        String cat = category != null ? category.toUpperCase(Locale.ROOT) : "OTHER";
        if ("CRIME".equals(cat) || "MEDICAL".equals(cat) || "OTHER".equals(cat)) {
            return new EmergencyGuidanceDto(
                    true,
                    "CALL_EMERGENCY_HOTLINE",
                    "/hotlines",
                    "Critical emergency detected. Call the primary emergency hotline or fallback numbers immediately, or continue to Disaster Safeway.",
                    SUGGESTED_HOTLINES.subList(0, Math.min(3, SUGGESTED_HOTLINES.size())));
        }
        return new EmergencyGuidanceDto(
                true,
                "CRITICAL_ALERT_POPUP",
                "/evacuation-plans",
                "Critical hazard reported. Access Disaster Safeway for immediate evacuation facilities and emergency hotlines.",
                SUGGESTED_HOTLINES);
    }

    private String generateUniqueReferenceNumber(Long id, int year) {
        int currentYear = year > 0 ? year : Year.now().getValue();
        long seq = id != null ? id : 1L;
        String candidate = String.format("BRGY-%d-%03d", currentYear, seq);
        while (incidentRepository.existsByReferenceNumberIgnoreCase(candidate)) {
            seq++;
            candidate = String.format("BRGY-%d-%03d", currentYear, seq);
        }
        return candidate;
    }

    private String generateQueueingNumber(String priority, Long id) {
        int pNum = switch (priority) {
            case "CRITICAL" -> 1;
            case "HIGH" -> 2;
            case "MEDIUM" -> 3;
            default -> 4;
        };
        long seq = id != null ? id : 1L;
        return String.format("INC - P%d - %03d", pNum, seq);
    }

    private static String normalizeCategory(String category) {
        String clean = trimToNull(category);
        if (clean == null) {
            throw new IncidentValidationException(
                    "Incident category is required (FIRE, CRIME, MEDICAL, RESCUE, UTILITY, OTHER).");
        }
        String upper = clean.toUpperCase(Locale.ROOT);
        if (!VALID_CATEGORIES.contains(upper)) {
            throw new IncidentValidationException(
                    "Invalid incident category '" + category
                            + "'. Allowed: FIRE, CRIME, MEDICAL, RESCUE, UTILITY, OTHER.");
        }
        return upper;
    }

    private static TriageResolution resolveTriage(
            String category,
            String subCategory,
            String customIssue,
            String requestedPriority,
            Integer requestedSeverity) {
        String cleanSub = trimToNull(subCategory);
        String cleanCustom = trimToNull(customIssue);

        if (cleanSub != null) {
            boolean isOtherOption = "OTHER".equalsIgnoreCase(cleanSub)
                    || "OTHER (CUSTOM ISSUE)".equalsIgnoreCase(cleanSub)
                    || cleanSub.toLowerCase(Locale.ROOT).startsWith("other / specify issue");
            if (isOtherOption) {
                String resolvedText = cleanCustom != null ? cleanCustom : "Other (Custom Issue)";
                return new TriageResolution("MEDIUM", resolvedText);
            }

            List<SubCategoryInfo> presets = SUB_CATEGORIES_BY_CATEGORY.getOrDefault(category, List.of());
            for (SubCategoryInfo preset : presets) {
                if (preset.label().equalsIgnoreCase(cleanSub) || preset.id().equalsIgnoreCase(cleanSub)) {
                    return new TriageResolution(preset.priority(), preset.label());
                }
            }
            // Custom text submitted directly as subCategory (e.g. from "Other" textbox) defaults to P3 MEDIUM.
            return new TriageResolution("MEDIUM", cleanSub);
        }

        if (cleanCustom != null) {
            return new TriageResolution("MEDIUM", cleanCustom);
        }

        return new TriageResolution(resolvePriority(requestedPriority, requestedSeverity), null);
    }

    private static String resolvePriority(String priority, Integer severityScore) {
        String clean = trimToNull(priority);
        if (clean != null) {
            String upper = clean.toUpperCase(Locale.ROOT);
            return switch (upper) {
                case "CRITICAL", "P1", "1" -> "CRITICAL";
                case "HIGH", "P2", "2" -> "HIGH";
                case "MEDIUM", "P3", "3" -> "MEDIUM";
                case "LOW", "P4", "4" -> "LOW";
                default -> throw new IncidentValidationException(
                        "Invalid priority '" + priority + "'. Allowed: CRITICAL, HIGH, MEDIUM, LOW.");
            };
        }
        if (severityScore != null) {
            return priorityFromSeverity(severityScore);
        }
        throw new IncidentValidationException("Urgency/priority level is required (CRITICAL, HIGH, MEDIUM, LOW).");
    }

    private static ReporterNameParts resolveReporterName(CreateIncidentRequest request) {
        String first = trimToNull(request.reporterFirstName());
        String middle = trimToNull(request.reporterMiddleName());
        String last = trimToNull(request.reporterLastName());
        String suffix = trimToNull(request.reporterSuffix());
        if ("None".equalsIgnoreCase(suffix)) {
            suffix = null;
        }

        if (first != null || last != null) {
            if (first == null || last == null) {
                throw new IncidentValidationException("Both reporter first name and last name are required.");
            }
            List<String> parts = new ArrayList<>();
            parts.add(first);
            if (middle != null) parts.add(middle);
            parts.add(last);
            if (suffix != null) parts.add(suffix);
            String full = String.join(" ", parts);
            return new ReporterNameParts(full, first, middle, last, suffix);
        }

        String combined = trimToNull(request.reporterName());
        if (combined == null) {
            throw new IncidentValidationException("Reporter full name is required.");
        }
        return new ReporterNameParts(combined, null, null, null, suffix);
    }

    private static String normalizeAndValidateContact(String rawContact) {
        String clean = trimToNull(rawContact);
        if (clean == null) {
            throw new IncidentValidationException("Reporter mobile number is required.");
        }
        String stripped = clean.replaceAll("[\\s\\-()]", "");
        if (stripped.startsWith("+63")) {
            stripped = "0" + stripped.substring(3);
        } else if (stripped.startsWith("63") && stripped.length() == 12) {
            stripped = "0" + stripped.substring(2);
        }
        if (!stripped.matches("^09\\d{9}$")) {
            throw new IncidentValidationException(
                    "Reporter mobile number must be an 11-digit Philippine number (e.g. 09XXXXXXXXX or +639XXXXXXXXX).");
        }
        return stripped;
    }

    private static LocationParts resolveLocationParts(String rawPurok, String rawStreet, String rawLocationText) {
        String purok = trimToNull(rawPurok);
        String street = trimToNull(rawStreet);
        String locationText = trimToNull(rawLocationText);

        if (locationText == null && (purok != null || street != null)) {
            List<String> parts = new ArrayList<>();
            if (purok != null) parts.add(purok);
            if (street != null) parts.add(street);
            locationText = String.join(", ", parts);
        } else if (locationText != null && purok == null && street == null) {
            int commaIdx = locationText.indexOf(',');
            if (commaIdx > 0) {
                String candidatePurok = trimToNull(locationText.substring(0, commaIdx));
                String candidateStreet = trimToNull(locationText.substring(commaIdx + 1));
                if (candidatePurok != null && candidatePurok.toLowerCase(Locale.ROOT).startsWith("purok")) {
                    purok = candidatePurok;
                    street = candidateStreet;
                }
            }
        }
        return new LocationParts(purok, street, locationText);
    }

    private void attachWeatherSnapshot(Incident incident, Boolean linkWeather) {
        if (Boolean.FALSE.equals(linkWeather) || weatherService == null) {
            if (incident.getWeatherLinked() == null) {
                incident.setWeatherLinked(false);
            }
            return;
        }
        WeatherReport report = weatherService.getLatestReport();
        if (report == null || report.current() == null) {
            if (incident.getWeatherLinked() == null) {
                incident.setWeatherLinked(false);
            }
            return;
        }
        WeatherReport.Current current = report.current();
        incident.setWeatherLinked(true);
        incident.setWeatherLocation(report.location());
        incident.setWeatherCondition(current.description());
        incident.setWeatherTempC(current.temperatureC());
        incident.setWeatherWindKph(current.windKph());
        incident.setWeatherRainfallMm(current.rainfallMm());
        incident.setWeatherObservedAt(OffsetDateTime.ofInstant(
                Instant.ofEpochSecond(current.observedAtEpoch()),
                ZoneOffset.ofTotalSeconds(report.timezoneOffsetSeconds())));
        incident.setWeatherSummary(String.format(
                Locale.ROOT,
                "%s: %s (%.1f°C, Wind %.1f km/h, Rain %.1f mm)",
                report.location() != null ? report.location() : "Barangay Area",
                current.description() != null ? current.description() : "Unknown",
                current.temperatureC(),
                current.windKph(),
                current.rainfallMm()));
    }

    private static WeatherLinkDto buildWeatherDto(Incident incident) {
        if (!Boolean.TRUE.equals(incident.getWeatherLinked())) {
            return null;
        }
        return new WeatherLinkDto(
                true,
                incident.getWeatherLocation(),
                incident.getWeatherCondition(),
                incident.getWeatherTempC(),
                incident.getWeatherWindKph(),
                incident.getWeatherRainfallMm(),
                incident.getWeatherObservedAt(),
                incident.getWeatherSummary());
    }

    private static Map<String, List<String>> buildHazardTagsByCategory() {
        Map<String, List<String>> map = new LinkedHashMap<>();
        map.put("RESCUE", List.of("Trapped Individuals", "Rising Floodwater", "Stranded Commuters",
                "Blocked evacuation route", "Needs rescue boat"));
        map.put("FIRE", List.of("Active fire / heavy smoke", "Trapped occupants inside",
                "Spreading to nearby houses", "Gas leak / explosion risk", "Needs fire truck access"));
        map.put("MEDICAL", List.of("Unconscious / unresponsive", "Heavy bleeding / trauma",
                "Difficulty breathing", "Elderly / pregnant patient", "Needs ambulance / stretcher"));
        map.put("CRIME", List.of("Armed suspect / weapon seen", "Ongoing physical assault",
                "Robbery / break-in in progress", "Suspect fled the area", "Needs immediate Tanod / PNP"));
        map.put("UTILITY", List.of("Live / sparking power line", "Leaning / fallen electric pole",
                "Burst water pipe / street flood", "Clogged / overflowing drainage",
                "Transformer explosion / outage"));
        map.put("OTHER", List.of("Fallen tree blocking road", "Minor landslide / debris",
                "Hazardous open manhole", "Public safety / crowd disturbance", "Needs barangay inspection"));
        return Map.copyOf(map);
    }

    private static Map<String, List<SubCategoryInfo>> buildSubCategoriesByCategory() {
        Map<String, List<SubCategoryInfo>> map = new LinkedHashMap<>();
        map.put("RESCUE", List.of(
                new SubCategoryInfo("Trapped Individuals", "Trapped Individuals", "CRITICAL",
                        "Immediate threat to human life; persons trapped require instant extraction."),
                new SubCategoryInfo("Swiftwater / Flash Flood Rescue", "Swiftwater / Flash Flood Rescue", "CRITICAL",
                        "Fast-rising water poses immediate drowning risk; priority life-safety response."),
                new SubCategoryInfo("Landslide / Structural Collapse", "Landslide / Structural Collapse", "CRITICAL",
                        "Active ground movement or collapse threatens lives and nearby structures."),
                new SubCategoryInfo("Stranded Commuters / Vehicles", "Stranded Commuters / Vehicles", "HIGH",
                        "Urgent assistance required before water or hazard levels escalate."),
                new SubCategoryInfo("Fallen Tree Blocking Exit", "Fallen Tree Blocking Exit", "HIGH",
                        "Active evacuation route obstruction requiring rapid clearing."),
                new SubCategoryInfo("Minor Roadway Debris / Non-Blocking Branch",
                        "Minor Roadway Debris / Non-Blocking Branch", "MEDIUM",
                        "Timely clearing needed to prevent vehicular or pedestrian hazards."),
                new SubCategoryInfo("Post-Storm Property / Roof Check Request",
                        "Post-Storm Property / Roof Check Request", "LOW",
                        "Routine post-incident safety inspection scheduled during desk hours."),
                new SubCategoryInfo("other", "Other (Custom Issue)", "MEDIUM",
                        "Custom rescue issue logged for BDRRMC dispatcher assessment and triage.")));
        map.put("FIRE", List.of(
                new SubCategoryInfo("Residential / Structural Fire", "Residential / Structural Fire", "CRITICAL",
                        "Active structure fire threatens lives and neighboring homes."),
                new SubCategoryInfo("Electrical Fire / Transformer Explosion",
                        "Electrical Fire / Transformer Explosion", "CRITICAL",
                        "High-voltage fire hazard requiring immediate BFP & ALECO isolation."),
                new SubCategoryInfo("Gas Leak / Chemical Spill", "Gas Leak / Chemical Spill", "CRITICAL",
                        "Toxic or explosive hazard requiring immediate evacuation and containment."),
                new SubCategoryInfo("Grass / Brush Fire", "Grass / Brush Fire", "HIGH",
                        "Active outdoor fire that may spread to residential zones if uncontained."),
                new SubCategoryInfo("Smoke Sighting (Unconfirmed Source)", "Smoke Sighting (Unconfirmed Source)", "HIGH",
                        "Urgent verification needed to prevent a full-scale fire."),
                new SubCategoryInfo("Illegal Backyard / Trash Burning", "Illegal Backyard / Trash Burning", "MEDIUM",
                        "Smoke nuisance and minor fire risk requiring Barangay Tanod intervention."),
                new SubCategoryInfo("Fire Extinguisher / Hydrant Inspection Request",
                        "Fire Extinguisher / Hydrant Inspection Request", "LOW",
                        "Routine fire safety equipment maintenance and check."),
                new SubCategoryInfo("other", "Other (Custom Issue)", "MEDIUM",
                        "Custom fire-related report logged for BDRRMC and BFP triage.")));
        map.put("MEDICAL", List.of(
                new SubCategoryInfo("Cardiac Arrest / Unconscious Person", "Cardiac Arrest / Unconscious Person",
                        "CRITICAL", "Life-threatening medical emergency requiring immediate CPR/AED and ambulance."),
                new SubCategoryInfo("Severe Bleeding / Trauma", "Severe Bleeding / Trauma", "CRITICAL",
                        "Critical blood loss or major trauma requiring immediate emergency care."),
                new SubCategoryInfo("Difficulty Breathing / Severe Allergic Reaction",
                        "Difficulty Breathing / Severe Allergic Reaction", "CRITICAL",
                        "Acute airway compromise requiring immediate medical intervention."),
                new SubCategoryInfo("High Fever / Acute Pregnancy Complication",
                        "High Fever / Acute Pregnancy Complication", "HIGH",
                        "Urgent patient transport needed to nearest hospital or birthing facility."),
                new SubCategoryInfo("Minor Injury / First Aid Needed", "Minor Injury / First Aid Needed", "MEDIUM",
                        "Non-life-threatening wound or sprain needing BDRRMC first aid."),
                new SubCategoryInfo("Heat Exhaustion / Mild Fainting", "Heat Exhaustion / Mild Fainting", "MEDIUM",
                        "Needs timely hydration, vitals check, and medical observation."),
                new SubCategoryInfo("Routine Blood Pressure / Health Desk Assistance",
                        "Routine Blood Pressure / Health Desk Assistance", "LOW",
                        "Non-emergency health center assistance or senior wellness check."),
                new SubCategoryInfo("other", "Other (Custom Issue)", "MEDIUM",
                        "Custom medical concern logged for BDRRMC health unit review.")));
        map.put("CRIME", List.of(
                new SubCategoryInfo("Active Violence / Armed Threat", "Active Violence / Armed Threat", "CRITICAL",
                        "Immediate threat to public safety requiring urgent PNP & Tanod response."),
                new SubCategoryInfo("Robbery / Break-in in Progress", "Robbery / Break-in in Progress", "CRITICAL",
                        "Active criminal threat requiring immediate law enforcement dispatch."),
                new SubCategoryInfo("Suspicious Individual / Trespassing Alert",
                        "Suspicious Individual / Trespassing Alert", "HIGH",
                        "Active perimeter security concern requiring immediate Tanod patrol."),
                new SubCategoryInfo("Vehicular Accident (No Severe Injury)", "Vehicular Accident (No Severe Injury)",
                        "MEDIUM", "Traffic incident requiring barangay traffic control and documentation."),
                new SubCategoryInfo("Noise / Public Disturbance", "Noise / Public Disturbance", "MEDIUM",
                        "Community peace-and-order issue handled by Barangay Tanod."),
                new SubCategoryInfo("Lost Property / Minor Blotter Entry", "Lost Property / Minor Blotter Entry", "LOW",
                        "Routine barangay desk documentation and blotter recording."),
                new SubCategoryInfo("other", "Other (Custom Issue)", "MEDIUM",
                        "Custom peace-and-order report logged for Tanod & PNP review.")));
        map.put("UTILITY", List.of(
                new SubCategoryInfo("Submerged Live Transformer / Electrocution Risk",
                        "Submerged Live Transformer / Electrocution Risk", "CRITICAL",
                        "Immediate lethal electrical hazard in flooded area requiring instant power cut."),
                new SubCategoryInfo("Downed Live Power Line", "Downed Live Power Line", "HIGH",
                        "Electrocution and fire hazard requiring immediate perimeter cordon."),
                new SubCategoryInfo("Burst Water Main / Major Pipe Leak", "Burst Water Main / Major Pipe Leak", "HIGH",
                        "Roadway flooding and water supply disruption needing urgent utility action."),
                new SubCategoryInfo("Sagging Telecom / Cable Wire", "Sagging Telecom / Cable Wire", "MEDIUM",
                        "Low-hanging cable posing clearance hazard to passing vehicles."),
                new SubCategoryInfo("Localized Power Outage", "Localized Power Outage", "LOW",
                        "Routine utility outage logged for ALECO coordination."),
                new SubCategoryInfo("Clogged Drainage / Canal", "Clogged Drainage / Canal", "LOW",
                        "Preventive maintenance task for barangay clearing crew."),
                new SubCategoryInfo("Broken Streetlight", "Broken Streetlight", "LOW",
                        "Routine electrical repair scheduled by barangay maintenance."),
                new SubCategoryInfo("other", "Other (Custom Issue)", "MEDIUM",
                        "Custom utility issue logged for barangay maintenance & liaison review.")));
        map.put("OTHER", List.of(
                new SubCategoryInfo("Unidentified Chemical / Hazardous Spill",
                        "Unidentified Chemical / Hazardous Spill", "CRITICAL",
                        "Potentially toxic or flammable material requiring immediate evacuation."),
                new SubCategoryInfo("Aggressive Stray Animal Attacking Residents",
                        "Aggressive Stray Animal Attacking Residents", "HIGH",
                        "Active physical threat requiring urgent containment and medical check."),
                new SubCategoryInfo("Hazardous Road Obstruction", "Hazardous Road Obstruction", "MEDIUM",
                        "Debris or obstacle requiring timely clearing for motorist safety."),
                new SubCategoryInfo("General Barangay Assistance / Facility Request",
                        "General Barangay Assistance / Facility Request", "LOW",
                        "Routine community concern handled during regular desk hours."),
                new SubCategoryInfo("other", "Other (Custom Issue)", "MEDIUM",
                        "Custom community report logged for BDRRMC dispatcher triage.")));
        return Map.copyOf(map);
    }

    private static String priorityFromSeverity(Integer severityScore) {
        if (severityScore == null)
            return "MEDIUM";
        if (severityScore >= 4)
            return "CRITICAL";
        if (severityScore == 3)
            return "HIGH";
        if (severityScore == 2)
            return "MEDIUM";
        return "LOW";
    }

    private static int severityForPriority(String priority) {
        return switch (priority) {
            case "CRITICAL" -> 4;
            case "HIGH" -> 3;
            case "MEDIUM" -> 2;
            default -> 1;
        };
    }

    private static String slaForPriority(String priority) {
        return switch (priority) {
            case "CRITICAL" -> "SLA: < 5 mins dispatch";
            case "HIGH" -> "SLA: < 15 mins dispatch";
            case "MEDIUM" -> "SLA: < 1 hour dispatch";
            default -> "SLA: < Same Day Dispatch";
        };
    }

    private static String normalizeStatus(String status) {
        String clean = trimToNull(status);
        if (clean == null) {
            throw new IncidentValidationException("Status value cannot be blank.");
        }
        String upper = clean.toUpperCase(Locale.ROOT);
        if (!VALID_STATUSES.contains(upper)) {
            throw new IncidentValidationException(
                    "Invalid status '" + status + "'. Allowed: " + String.join(", ", VALID_STATUSES));
        }
        return upper;
    }

    private static boolean isTerminalStatus(String status) {
        return status != null && TERMINAL_STATUSES.contains(status.toUpperCase(Locale.ROOT));
    }

    private static String formatCoordinateFallback(Double lat, Double lng) {
        return String.format(Locale.ROOT, "GPS Pin (%.5f, %.5f)", lat, lng);
    }

    private static String trimToNull(String value) {
        if (value == null)
            return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private static String sanitizeFilename(String originalFilename) {
        String base = originalFilename != null ? Path.of(originalFilename).getFileName().toString() : "evidence.bin";
        String cleaned = base.replaceAll("[^a-zA-Z0-9._-]", "_");
        return cleaned.isBlank() ? "evidence.bin" : cleaned;
    }

    private static String extractExtension(String filename) {
        int idx = filename.lastIndexOf('.');
        return idx >= 0 ? filename.substring(idx).toLowerCase(Locale.ROOT) : "";
    }

    private static String inferContentType(String extension) {
        return switch (extension) {
            case ".jpg", ".jpeg" -> "image/jpeg";
            case ".png" -> "image/png";
            case ".mp4" -> "video/mp4";
            case ".mov" -> "video/quicktime";
            default -> "application/octet-stream";
        };
    }

    // ── Request / Response DTOs ─────────────────────────────────────────────

    private record TriageResolution(String priority, String resolvedSubCategory) {
    }

    private record ReporterNameParts(
            String fullName,
            String firstName,
            String middleName,
            String lastName,
            String suffix) {
    }

    private record LocationParts(String purok, String streetLandmark, String locationText) {
    }

    public record CreateIncidentRequest(
            String category,
            String priority,
            Integer severityScore,
            String description,
            String visibleHazards,
            Integer estimatedAffectedPeople,
            String reporterName,
            String reporterFirstName,
            String reporterMiddleName,
            String reporterLastName,
            String reporterSuffix,
            String reporterAffiliation,
            String reporterContact,
            Boolean keepConfidential,
            Double latitude,
            Double longitude,
            Double gpsAccuracyMeters,
            String purok,
            String streetLandmark,
            String locationText,
            OffsetDateTime observedAt,
            Boolean authoritiesNotified,
            String authoritiesNotifiedDetail,
            List<String> hazardTags,
            String subCategory,
            String customIssue,
            Boolean linkWeather) {
    }

    public record SosIncidentRequest(
            String category,
            String description,
            String visibleHazards,
            Integer estimatedAffectedPeople,
            String reporterName,
            String reporterAffiliation,
            String reporterContact,
            Boolean keepConfidential,
            Double latitude,
            Double longitude,
            Double gpsAccuracyMeters,
            String locationText,
            Boolean authoritiesNotified) {
    }

    public record UpdateIncidentStatusRequest(
            String status,
            String assignedResponseUnit,
            String assignedOfficerName,
            String dispatchUpdate,
            String adminNotes,
            String note,
            String actor,
            Boolean linkWeather) {
    }

    public record FollowUpRequest(
            String message,
            String reporterName,
            String visibleHazards,
            Integer estimatedAffectedPeople) {
    }

    public record EvidenceDto(
            String attachmentId,
            String fileName,
            String contentType,
            Long fileSizeBytes,
            String downloadUrl,
            OffsetDateTime uploadedAt) {
    }

    public record TimelineDto(
            String status,
            String eventType,
            String note,
            String actor,
            OffsetDateTime createdAt) {
    }

    public record EmergencyGuidanceDto(
            boolean requiresEmergencyRedirect,
            String emergencyAction,
            String safewayRedirectPath,
            String advisoryMessage,
            List<SuggestedHotlineInfo> hotlines) {
    }

    public record WeatherLinkDto(
            boolean linked,
            String location,
            String condition,
            Double temperatureC,
            Double windKph,
            Double rainfallMm,
            OffsetDateTime observedAt,
            String summary) {
    }

    public record SubCategoryInfo(
            String id,
            String label,
            String priority,
            String basis) {
    }

    public record IncidentResponse(
            Long id,
            String referenceNumber,
            String queueingNumber,
            String category,
            String priority,
            Integer severityScore,
            String slaTarget,
            String status,
            boolean active,
            String description,
            String visibleHazards,
            Integer estimatedAffectedPeople,
            List<String> hazardTags,
            String reporterName,
            String reporterFirstName,
            String reporterMiddleName,
            String reporterLastName,
            String reporterSuffix,
            String reporterAffiliation,
            String reporterContact,
            boolean keepConfidential,
            Double latitude,
            Double longitude,
            Double gpsAccuracyMeters,
            String purok,
            String streetLandmark,
            String locationText,
            OffsetDateTime observedAt,
            boolean authoritiesNotified,
            String authoritiesNotifiedDetail,
            String assignedResponseUnit,
            String assignedOfficerName,
            String dispatchUpdate,
            String adminNotes,
            OffsetDateTime reportedAt,
            OffsetDateTime updatedAt,
            List<EvidenceDto> evidenceFiles,
            List<TimelineDto> timeline,
            EmergencyGuidanceDto emergencyGuidance,
            String subCategory,
            boolean weatherLinked,
            String weatherSummary,
            WeatherLinkDto weatherDetails) {
    }

    public record IncidentSummaryResponse(
            long totalReports,
            long activeReports,
            long resolvedReports,
            Map<String, Long> byCategory,
            Map<String, Long> byPriority,
            Map<String, Long> byStatus) {
    }

    public record PriorityInfo(
            String value,
            String label,
            String description,
            String slaTarget) {
    }

    public record SuggestedHotlineInfo(
            String id,
            String name,
            String numbers,
            String appliesTo) {
    }

    public record IncidentMetadataResponse(
            List<String> categories,
            List<PriorityInfo> priorities,
            List<String> hazardTags,
            String bdrrmcHotline,
            List<SuggestedHotlineInfo> suggestedHotlines,
            List<String> suffixes,
            List<String> affiliations,
            List<String> puroks,
            List<String> responseUnits,
            Map<String, List<String>> hazardTagsByCategory,
            Map<String, List<SubCategoryInfo>> subCategoriesByCategory) {
    }

    public record EvidenceDownload(
            Resource resource,
            String fileName,
            String contentType) {
    }

    public static class IncidentNotFoundException extends RuntimeException {
        public IncidentNotFoundException(String message) {
            super(message);
        }
    }

    public static class IncidentValidationException extends RuntimeException {
        public IncidentValidationException(String message) {
            super(message);
        }
    }
}
