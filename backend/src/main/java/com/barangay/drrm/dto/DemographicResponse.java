package com.barangay.drrm.dto;

import com.barangay.drrm.model.BarangayDemographic;

import java.time.OffsetDateTime;

/** One purok's record as the API returns it. */
public record DemographicResponse(
        Long id,
        String purokName,
        int totalPopulation,
        int seniorCitizens,
        int pwdCount,
        int infantsToddlers,
        int pregnantWomen,
        OffsetDateTime updatedAt,
        java.util.Map<String, Integer> disabilityBreakdown
) {
    public static DemographicResponse from(BarangayDemographic d) {
        return new DemographicResponse(
                d.getId(),
                d.getPurokName(),
                orZero(d.getTotalPopulation()),
                orZero(d.getSeniorCitizens()),
                orZero(d.getPwdCount()),
                orZero(d.getInfantsToddlers()),
                orZero(d.getPregnantWomen()),
                d.getUpdatedAt(),
                com.barangay.drrm.model.DisabilityType.parseBreakdown(d.getDisabilityBreakdown()));
    }

    private static int orZero(Integer value) {
        return value == null ? 0 : value;
    }
}
