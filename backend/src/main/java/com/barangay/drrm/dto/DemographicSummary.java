package com.barangay.drrm.dto;

import java.time.OffsetDateTime;

/**
 * Barangay-wide totals across every purok, for the dashboard cards and chart.
 * asOf is the latest update among the records, or null when there are none.
 */
public record DemographicSummary(
        int purokCount,
        int totalPopulation,
        int seniorCitizens,
        int pwdCount,
        int infantsToddlers,
        int pregnantWomen,
        OffsetDateTime asOf,
        java.util.Map<String, Integer> disabilityBreakdown
) {
}
