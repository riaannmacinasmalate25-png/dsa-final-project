package com.barangay.drrm.dto;

import com.barangay.drrm.model.FamilyMember;
import com.barangay.drrm.model.UserProfile;
import com.barangay.drrm.model.UserRole;
import com.barangay.drrm.model.VulnerabilityCategory;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

public final class AuthDtos {

    private AuthDtos() {
    }

    public record FamilyMemberRequest(
            String firstName,
            String middleName,
            String lastName,
            String fullName,
            String relationship,
            LocalDate birthday,
            Integer age,
            VulnerabilityCategory category,
            List<VulnerabilityCategory> categories,
            String sex,
            String disabilityType,
            String disabilityOther) {
    }

    public record RegisterRequest(
            String email,
            String username,
            String password,
            String fullName,
            String firstName,
            String middleName,
            String middleInitial,
            String lastName,
            LocalDate birthday,
            Integer age,
            String address,
            String purok,
            String contactNumber,
            VulnerabilityCategory primaryCategory,
            String recoveryCode,
            List<FamilyMemberRequest> familyMembers,
            List<VulnerabilityCategory> categories,
            String sex,
            String disabilityType,
            String disabilityOther) {
    }

    public record LoginRequest(
            String email,
            String username,
            String password) {

        public String identifier() {
            if (email != null && !email.isBlank()) {
                return email;
            }
            return username;
        }
    }

    public record ProfileUpdateRequest(
            String email,
            String fullName,
            String firstName,
            String middleName,
            String middleInitial,
            String lastName,
            LocalDate birthday,
            Integer age,
            String address,
            String purok,
            String contactNumber,
            VulnerabilityCategory primaryCategory,
            List<VulnerabilityCategory> categories,
            String sex,
            String disabilityType,
            String disabilityOther) {
    }

    public record ChangePasswordRequest(
            String currentPassword,
            String newPassword) {
    }

    public record FamilyMemberResponse(
            UUID id,
            String fullName,
            String firstName,
            String middleName,
            String lastName,
            String relationship,
            LocalDate birthday,
            Integer age,
            VulnerabilityCategory category,
            List<VulnerabilityCategory> categories,
            String sex,
            String disabilityType,
            String disabilityOther,
            OffsetDateTime createdAt,
            OffsetDateTime updatedAt) {

        public static FamilyMemberResponse from(FamilyMember member) {
            return new FamilyMemberResponse(
                    member.getId(),
                    member.getFullName(),
                    member.getFirstName(),
                    member.getMiddleName(),
                    member.getLastName(),
                    member.getRelationship(),
                    member.getBirthday(),
                    member.getAge(),
                    member.getCategory(),
                    member.getCategories(),
                    member.getSex(),
                    member.getDisabilityType(),
                    member.getDisabilityOther(),
                    member.getCreatedAt(),
                    member.getUpdatedAt()
            );
        }
    }

    public record HouseholdSummaryDto(
            int totalFamilySize,
            int regularCount,
            int pwdCount,
            int seniorCount,
            int pregnantCount,
            int childrenCount,
            boolean hasPwd,
            boolean hasSenior,
            boolean hasPregnant,
            boolean hasChildren,
            String recommendedPriority) {

        public static HouseholdSummaryDto from(UserProfile user) {
            int regular = user.countCategory(VulnerabilityCategory.REGULAR);
            int pwd = user.countCategory(VulnerabilityCategory.PWD);
            int senior = user.countCategory(VulnerabilityCategory.SENIOR);
            int pregnant = user.countCategory(VulnerabilityCategory.PREGNANT);
            int children = user.countCategory(VulnerabilityCategory.CHILDREN);

            int vulnFlags = 0;
            if (pwd > 0) vulnFlags++;
            if (senior > 0) vulnFlags++;
            if (pregnant > 0) vulnFlags++;
            if (children > 0) vulnFlags++;

            String priority = vulnFlags == 0 ? "LOW" : (vulnFlags == 1 ? "MEDIUM" : "HIGH");
            return new HouseholdSummaryDto(
                    user.getTotalFamilySize(),
                    regular,
                    pwd,
                    senior,
                    pregnant,
                    children,
                    pwd > 0,
                    senior > 0,
                    pregnant > 0,
                    children > 0,
                    priority
            );
        }
    }

    public record UserProfileResponse(
            UUID id,
            String urn,
            String email,
            String username,
            String fullName,
            String firstName,
            String middleName,
            String middleInitial,
            String lastName,
            LocalDate birthday,
            Integer age,
            String address,
            String contactNumber,
            VulnerabilityCategory primaryCategory,
            List<VulnerabilityCategory> categories,
            UserRole role,
            List<FamilyMemberResponse> familyMembers,
            HouseholdSummaryDto householdSummary,
            String sex,
            String disabilityType,
            String disabilityOther,
            boolean active,
            boolean familyHead,
            java.util.UUID householdHeadId,
            OffsetDateTime createdAt,
            OffsetDateTime updatedAt) {

        public static UserProfileResponse from(UserProfile user) {
            List<FamilyMemberResponse> members = user.getFamilyMembers() == null
                    ? List.of()
                    : user.getFamilyMembers().stream().map(FamilyMemberResponse::from).toList();
            return new UserProfileResponse(
                    user.getId(),
                    user.getUrn(),
                    user.getEmail(),
                    user.getUsername(),
                    user.getFullName(),
                    user.getFirstName(),
                    user.getMiddleName(),
                    user.getMiddleInitial(),
                    user.getLastName(),
                    user.getBirthday(),
                    user.getAge(),
                    user.getAddress(),
                    user.getContactNumber(),
                    user.getPrimaryCategory(),
                    user.getCategories(),
                    user.getRole(),
                    members,
                    HouseholdSummaryDto.from(user),
                    user.getSex(),
                    user.getDisabilityType(),
                    user.getDisabilityOther(),
                    user.isActive(),
                    user.isFamilyHead(),
                    user.getHouseholdHeadId(),
                    user.getCreatedAt(),
                    user.getUpdatedAt()
            );
        }
    }

    public record AuthResponse(
            String token,
            String tokenType,
            UserProfileResponse user) {
    }
}
