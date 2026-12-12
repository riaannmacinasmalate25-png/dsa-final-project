package com.barangay.drrm.service;

import com.barangay.drrm.dto.HouseholdDetailsDto;
import com.barangay.drrm.model.FamilyMember;
import com.barangay.drrm.model.ReliefRequest;
import com.barangay.drrm.model.UserProfile;
import com.barangay.drrm.model.VulnerabilityCategory;
import com.barangay.drrm.repository.ReliefRequestRepository;
import com.barangay.drrm.repository.UserProfileRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@Service
public class HouseholdDetailsService {

    private final ReliefRequestRepository reliefRequestRepository;
    private final UserProfileRepository userProfileRepository;

    public HouseholdDetailsService(
            ReliefRequestRepository reliefRequestRepository,
            UserProfileRepository userProfileRepository) {

        this.reliefRequestRepository = reliefRequestRepository;
        this.userProfileRepository = userProfileRepository;
    }

    @Transactional(readOnly = true)
    public HouseholdDetailsDto getHouseholdDetails(Long requestId) {

        ReliefRequest request = reliefRequestRepository
                .findById(requestId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Relief request not found"
                ));

        UserProfile linkedUser = request.getUser();

        // Handle older relief requests without linked accounts.
        if (linkedUser == null) {
            return new HouseholdDetailsDto(
                    request.getId(),
                    request.getReferenceNumber(),
                    false,
                    request.getHouseholdSize(),
                    null,
                    List.of()
            );
        }

        UserProfile user = userProfileRepository
                .findWithFamilyById(linkedUser.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Linked user profile not found"
                ));

        HouseholdDetailsDto.HeadOfHousehold head =
                new HouseholdDetailsDto.HeadOfHousehold(
                        user.getFullName(),
                        user.getUrn(),
                        user.getBirthday(),
                        user.getAge(),
                        user.getContactNumber(),
                        user.getAddress(),
                        mapCategories(
                                user.getPrimaryCategory(),
                                user.getCategories()
                        )
                );

        List<HouseholdDetailsDto.Member> members =
                user.getFamilyMembers()
                        .stream()
                        .map(this::mapMember)
                        .toList();

        return new HouseholdDetailsDto(
                request.getId(),
                user.getUrn(),
                true,
                user.getTotalFamilySize(),
                head,
                members
        );
    }

    private HouseholdDetailsDto.Member mapMember(
            FamilyMember member) {

        return new HouseholdDetailsDto.Member(
                member.getFullName(),
                member.getRelationship(),
                member.getBirthday(),
                member.getAge(),
                mapCategories(
                        member.getCategory(),
                        member.getCategories()
                )
        );
    }

    private List<String> mapCategories(
            VulnerabilityCategory primary,
            List<VulnerabilityCategory> categories) {

        Set<VulnerabilityCategory> combined =
                new LinkedHashSet<>();

        if (primary != null) {
            combined.add(primary);
        }

        if (categories != null) {
            combined.addAll(categories);
        }

        if (combined.size() > 1) {
            combined.remove(VulnerabilityCategory.REGULAR);
        }

        return combined.stream()
                .map(Enum::name)
                .toList();
    }
}