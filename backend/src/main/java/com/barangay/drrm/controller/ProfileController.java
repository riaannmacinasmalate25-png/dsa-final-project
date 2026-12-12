package com.barangay.drrm.controller;

import com.barangay.drrm.dto.AuthDtos.ChangePasswordRequest;
import com.barangay.drrm.dto.AuthDtos.FamilyMemberRequest;
import com.barangay.drrm.dto.AuthDtos.FamilyMemberResponse;
import com.barangay.drrm.dto.AuthDtos.ProfileUpdateRequest;
import com.barangay.drrm.dto.AuthDtos.UserProfileResponse;
import com.barangay.drrm.model.ReliefBatch;
import com.barangay.drrm.model.ReliefRequest;
import com.barangay.drrm.repository.ReliefRequestRepository;
import com.barangay.drrm.security.AuthenticatedUser;
import com.barangay.drrm.security.SecurityUtils;
import com.barangay.drrm.service.IncidentService;
import com.barangay.drrm.service.IncidentService.IncidentResponse;
import com.barangay.drrm.service.QueueOrderService;
import com.barangay.drrm.service.ReliefBatchService;
import com.barangay.drrm.service.ReliefEnrolmentService;
import com.barangay.drrm.service.UserProfileService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/profile")
@PreAuthorize("isAuthenticated()")
public class ProfileController {

    private final UserProfileService userProfileService;
    private final ReliefRequestRepository reliefRequestRepository;
    private final QueueOrderService queueOrderService;
    private final ReliefBatchService reliefBatchService;
    private final IncidentService incidentService;
    private final ReliefEnrolmentService enrolment;

    public ProfileController(UserProfileService userProfileService,
                             ReliefRequestRepository reliefRequestRepository,
                             QueueOrderService queueOrderService,
                             ReliefBatchService reliefBatchService,
                             IncidentService incidentService,
                             ReliefEnrolmentService enrolment) {
        this.userProfileService = userProfileService;
        this.reliefRequestRepository = reliefRequestRepository;
        this.queueOrderService = queueOrderService;
        this.reliefBatchService = reliefBatchService;
        this.incidentService = incidentService;
        this.enrolment = enrolment;
    }

    public record MyReliefRequestView(
            Long id,
            String referenceNumber,
            String representativeName,
            String address,
            String contactNumber,
            Integer householdSize,
            String priorityLevel,
            Integer queueNumber,
            String claimStatus,
            Integer batchNumber,
            LocalDate scheduleDate,
            LocalTime scheduleTime,
            String site,
            List<String> vulnerabilities,
            OffsetDateTime submittedAt) {
    }

    @GetMapping
    public ResponseEntity<UserProfileResponse> getProfile() {
        AuthenticatedUser current = SecurityUtils.requireCurrentUser();
        return ResponseEntity.ok(userProfileService.getProfile(current.userId()));
    }

    @PutMapping
    public ResponseEntity<UserProfileResponse> updateProfile(@RequestBody ProfileUpdateRequest request) {
        AuthenticatedUser current = SecurityUtils.requireCurrentUser();
        UserProfileResponse saved = userProfileService.updateProfile(current.userId(), request);
        enrolment.sync();
        return ResponseEntity.ok(saved);
    }

    @PutMapping("/password")
    public ResponseEntity<Map<String, String>> changePassword(@RequestBody ChangePasswordRequest request) {
        AuthenticatedUser current = SecurityUtils.requireCurrentUser();
        userProfileService.changePassword(current.userId(), request);
        return ResponseEntity.ok(Map.of("message", "Password updated successfully."));
    }

    @PostMapping("/family")
    public ResponseEntity<FamilyMemberResponse> addFamilyMember(@RequestBody FamilyMemberRequest request) {
        AuthenticatedUser current = SecurityUtils.requireCurrentUser();
        userProfileService.requireFamilyHead(current.userId());
        FamilyMemberResponse added = userProfileService.addFamilyMember(current.userId(), request);
        enrolment.sync();
        return ResponseEntity.status(HttpStatus.CREATED).body(added);
    }

    @PutMapping("/family/{id}")
    public ResponseEntity<FamilyMemberResponse> updateFamilyMember(@PathVariable UUID id,
                                                                   @RequestBody FamilyMemberRequest request) {
        AuthenticatedUser current = SecurityUtils.requireCurrentUser();
        userProfileService.requireFamilyHead(current.userId());
        FamilyMemberResponse saved = userProfileService.updateFamilyMember(current.userId(), id, request);
        enrolment.sync();
        return ResponseEntity.ok(saved);
    }

    @DeleteMapping("/family/{id}")
    public ResponseEntity<Void> deleteFamilyMember(@PathVariable UUID id) {
        AuthenticatedUser current = SecurityUtils.requireCurrentUser();
        userProfileService.requireFamilyHead(current.userId());
        userProfileService.deleteFamilyMember(current.userId(), id);
        enrolment.sync();
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/relief-requests")
    public ResponseEntity<List<MyReliefRequestView>> myReliefRequests() {
        AuthenticatedUser current = SecurityUtils.requireCurrentUser();
        List<ReliefRequest> mine = reliefRequestRepository.findByUserIdOrderBySubmittedAtDesc(current.userId());
        Map<Integer, ReliefBatch> batchMap = reliefBatchService.batchesByNumber();
        List<ReliefRequest> line = queueOrderService.servingOrder();

        List<MyReliefRequestView> views = new ArrayList<>(mine.size());
        for (ReliefRequest req : mine) {
            Integer place = null;
            for (int i = 0; i < line.size(); i++) {
                if (req.getId().equals(line.get(i).getId())) {
                    place = i + 1;
                    break;
                }
            }
            ReliefBatchService.Schedule schedule = ReliefBatchService.scheduleFor(req, batchMap);
            List<String> vulns = new ArrayList<>();
            if (req.isPwd()) vulns.add("PWD");
            if (req.isSeniorCitizen()) vulns.add("SENIOR");
            if (req.isSingleParent()) vulns.add("SINGLE_PARENT");
            if (req.isPregnantOrLactating()) vulns.add("PREGNANT");
            if (req.isChildren()) vulns.add("CHILDREN");

            views.add(new MyReliefRequestView(
                    req.getId(),
                    req.getDisplayReference(),
                    ReliefBatchService.toNameCase(req.getRepresentativeName()),
                    req.getAddress(),
                    req.getContactNumber(),
                    req.getHouseholdSize(),
                    req.getPriorityLevel(),
                    place,
                    req.getClaimStatus(),
                    req.batchOrFirst(),
                    schedule.date(),
                    schedule.time(),
                    schedule.site(),
                    vulns,
                    req.getSubmittedAt()
            ));
        }
        return ResponseEntity.ok(views);
    }

    @GetMapping("/incidents")
    public ResponseEntity<List<IncidentResponse>> myIncidents() {
        AuthenticatedUser current = SecurityUtils.requireCurrentUser();
        return ResponseEntity.ok(incidentService.getIncidentsForUser(current.userId()));
    }
}
