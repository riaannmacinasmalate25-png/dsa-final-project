package com.barangay.drrm.model;

import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.Map;

/** Disability categories of RA 7277 (Magna Carta for Persons with Disability), plus OTHER with free text. */
public enum DisabilityType {
    VISUAL("Visual disability"),
    HEARING("Hearing disability"),
    SPEECH("Speech and language impairment"),
    PHYSICAL("Physical / orthopedic disability"),
    INTELLECTUAL("Intellectual disability"),
    PSYCHOSOCIAL("Psychosocial disability"),
    LEARNING("Learning disability"),
    CHRONIC_ILLNESS("Chronic illness"),
    OTHER("Other");

    private final String label;

    DisabilityType(String label) {
        this.label = label;
    }

    public String label() {
        return label;
    }

    /** The type named by a stored or submitted value, or null when blank. Throws on an unknown name. */
    public static DisabilityType parse(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return valueOf(value.trim().toUpperCase(java.util.Locale.ROOT));
    }

    /** Stored breakdown "VISUAL=2,HEARING=1" to a map with every type present (zero when absent). */
    public static Map<String, Integer> parseBreakdown(String stored) {
        Map<String, Integer> counts = new LinkedHashMap<>();
        for (DisabilityType type : values()) {
            counts.put(type.name(), 0);
        }
        if (stored != null && !stored.isBlank()) {
            Arrays.stream(stored.split(",")).map(String::trim).filter(s -> s.contains("=")).forEach(pair -> {
                String[] parts = pair.split("=", 2);
                try {
                    counts.merge(parts[0], Integer.parseInt(parts[1]), Integer::sum);
                } catch (NumberFormatException ignored) {
                    // A malformed entry is skipped rather than failing every read.
                }
            });
        }
        return counts;
    }

    public static String formatBreakdown(Map<String, Integer> counts) {
        StringBuilder out = new StringBuilder();
        counts.forEach((name, count) -> {
            if (count != null && count > 0) {
                if (out.length() > 0) {
                    out.append(',');
                }
                out.append(name).append('=').append(count);
            }
        });
        return out.toString();
    }
}
