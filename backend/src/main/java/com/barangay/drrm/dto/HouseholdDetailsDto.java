package com.barangay.drrm.dto;

import java.time.LocalDate;
import java.util.List;

public record HouseholdDetailsDto(
        Long reliefRequestId,
        String referenceNumber,
        boolean linkedAccount,
        Integer householdSize,
        HeadOfHousehold headOfHousehold,
        List<Member> familyMembers
) {

    public record HeadOfHousehold(
            String fullName,
            String urn,
            LocalDate birthday,
            Integer age,
            String contactNumber,
            String address,
            List<String> categories
    ) {
    }

    public record Member(
            String fullName,
            String relationship,
            LocalDate birthday,
            Integer age,
            List<String> categories
    ) {
    }
}