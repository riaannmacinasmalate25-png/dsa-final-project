package com.barangay.drrm.controller;

import com.barangay.drrm.dto.AuthDtos.FamilyMemberRequest;
import com.barangay.drrm.dto.AuthDtos.FamilyMemberResponse;
import com.barangay.drrm.dto.AuthDtos.ProfileUpdateRequest;
import com.barangay.drrm.dto.AuthDtos.RegisterRequest;
import com.barangay.drrm.dto.AuthDtos.UserProfileResponse;
import com.barangay.drrm.model.UserRole;
import com.barangay.drrm.security.SecurityUtils;
import com.barangay.drrm.service.AdminActionLogService;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;

/**
 * The Account Editor's API: list and read accounts (admin and Mayor), create, edit, reset a password,
 * change a role and deactivate (admin only). Every change is written to the admin action log.
 */
@RestController
@RequestMapping("/api/admin/users")
@PreAuthorize("hasAnyRole('ADMIN', 'MAYOR')")
public class AdminUserController {

    public record FamilyHeadRequest(boolean familyHead) {
    }

    public record ActiveRequest(boolean active) {
    }

    public record RoleRequest(UserRole role) {
    }

    public record PasswordRequest(String newPassword) {
    }

    private static final String ACCOUNT = "Account";

    private final UserProfileService userProfileService;
    private final AdminActionLogService actionLog;
    private final ReliefEnrolmentService enrolment;

    public AdminUserController(UserProfileService userProfileService, AdminActionLogService actionLog,
                               ReliefEnrolmentService enrolment) {
        this.userProfileService = userProfileService;
        this.actionLog = actionLog;
        this.enrolment = enrolment;
    }

    @GetMapping
    public ResponseEntity<List<UserProfileResponse>> listUsers() {
        return ResponseEntity.ok(userProfileService.listAllUsersForAdmin());
    }

    @GetMapping("/{id}")
    public ResponseEntity<UserProfileResponse> getUser(@PathVariable UUID id) {
        return ResponseEntity.ok(userProfileService.getUserForAdmin(id));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<UserProfileResponse> createUser(@RequestBody RegisterRequest request,
                                                          @RequestParam(defaultValue = "CITIZEN") UserRole role) {
        UserProfileResponse created = userProfileService.createAccountForAdmin(request, role);
        enrolment.sync();
        actionLog.record("Created", ACCOUNT, created.id().toString(),
                "Created " + role.name().toLowerCase() + " account for " + created.fullName() + " (" + created.email() + ")");
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<UserProfileResponse> updateUser(@PathVariable UUID id, @RequestBody ProfileUpdateRequest request) {
        UserProfileResponse saved = userProfileService.updateProfile(id, request);
        enrolment.sync();
        actionLog.record("Updated", ACCOUNT, id.toString(), "Edited the profile of " + saved.fullName() + " (" + saved.email() + ")");
        return ResponseEntity.ok(saved);
    }

    @PutMapping("/{id}/active")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<UserProfileResponse> setActive(@PathVariable UUID id, @RequestBody ActiveRequest request) {
        if (!request.active() && SecurityUtils.requireCurrentUser().userId().equals(id)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "You cannot deactivate your own account.");
        }
        UserProfileResponse saved = userProfileService.setActive(id, request.active());
        actionLog.record("Updated", ACCOUNT, id.toString(),
                (request.active() ? "Reactivated" : "Deactivated") + " the account of " + saved.fullName() + " (" + saved.email() + ")");
        return ResponseEntity.ok(saved);
    }

    @PutMapping("/{id}/family-head")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<UserProfileResponse> setFamilyHead(@PathVariable UUID id, @RequestBody FamilyHeadRequest request) {
        UserProfileResponse saved = userProfileService.setFamilyHead(id, request.familyHead());
        enrolment.sync();
        actionLog.record("Updated", ACCOUNT, id.toString(),
                (request.familyHead() ? "Marked as family head: " : "Removed family head status from ") + saved.fullName() + " (" + saved.email() + ")");
        return ResponseEntity.ok(saved);
    }

    @PutMapping("/{id}/role")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<UserProfileResponse> setRole(@PathVariable UUID id, @RequestBody RoleRequest request) {
        if (SecurityUtils.requireCurrentUser().userId().equals(id)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "You cannot change your own role.");
        }
        UserProfileResponse saved = userProfileService.setRole(id, request.role());
        actionLog.record("Updated", ACCOUNT, id.toString(),
                "Changed the role of " + saved.fullName() + " (" + saved.email() + ") to " + saved.role());
        return ResponseEntity.ok(saved);
    }

    @PutMapping("/{id}/password")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> resetPassword(@PathVariable UUID id, @RequestBody PasswordRequest request) {
        userProfileService.resetPassword(id, request.newPassword());
        UserProfileResponse user = userProfileService.getUserForAdmin(id);
        actionLog.record("Updated", ACCOUNT, id.toString(), "Reset the password of " + user.fullName() + " (" + user.email() + ")");
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/family")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<FamilyMemberResponse> addFamilyMember(@PathVariable UUID id, @RequestBody FamilyMemberRequest request) {
        FamilyMemberResponse added = userProfileService.addFamilyMember(id, request);
        enrolment.sync();
        actionLog.record("Created", "Family member", added.id().toString(),
                "Added household member " + added.fullName() + " to the account of " + ownerName(id));
        return ResponseEntity.status(HttpStatus.CREATED).body(added);
    }

    @PutMapping("/{id}/family/{memberId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<FamilyMemberResponse> updateFamilyMember(@PathVariable UUID id, @PathVariable UUID memberId,
                                                                   @RequestBody FamilyMemberRequest request) {
        FamilyMemberResponse saved = userProfileService.updateFamilyMember(id, memberId, request);
        enrolment.sync();
        actionLog.record("Updated", "Family member", memberId.toString(),
                "Edited household member " + saved.fullName() + " of the account of " + ownerName(id));
        return ResponseEntity.ok(saved);
    }

    @DeleteMapping("/{id}/family/{memberId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deleteFamilyMember(@PathVariable UUID id, @PathVariable UUID memberId) {
        String owner = ownerName(id);
        userProfileService.deleteFamilyMember(id, memberId);
        enrolment.sync();
        actionLog.record("Deleted", "Family member", memberId.toString(), "Removed a household member from the account of " + owner);
        return ResponseEntity.noContent().build();
    }

    private String ownerName(UUID id) {
        return userProfileService.getUserForAdmin(id).fullName();
    }
}
