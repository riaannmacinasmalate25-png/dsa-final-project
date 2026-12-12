package com.barangay.drrm.service;

import com.barangay.drrm.dto.RegistrationCountRequest;
import com.barangay.drrm.dto.RegistrationCountResponse;
import com.barangay.drrm.model.BarangayDemographic;
import com.barangay.drrm.model.DisabilityType;
import com.barangay.drrm.model.ResidentRegistration;
import com.barangay.drrm.repository.BarangayDemographicRepository;
import com.barangay.drrm.repository.ResidentRegistrationRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.Period;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * Adds a newly registered household to the demographic counts.
 *
 * <p>Every person (the account holder and each household member) adds 1 to the total. A person is
 * counted once in each group they belong to: under 18 or "child" ticked is an infant/minor, 60 or over
 * or "senior" ticked is a senior citizen, and "pwd" / "pregnant" come from the ticks.
 */
@Service
public class ResidentRegistrationService {

    /** The record the counts are added to when there is more than one record. */
    static final String DEFAULT_RECORD_NAME = "Barangay total";
    static final int MINOR_BELOW_AGE = 18;
    static final int SENIOR_FROM_AGE = 60;
    /** The account holder plus the form's 20 household members. */
    static final int MAX_PEOPLE = 21;
    private static final Set<String> SECTORS = Set.of("child", "senior", "pwd", "pregnant");

    private final BarangayDemographicRepository demographics;
    private final ResidentRegistrationRepository registrations;

    public ResidentRegistrationService(BarangayDemographicRepository demographics,
                                       ResidentRegistrationRepository registrations) {
        this.demographics = demographics;
        this.registrations = registrations;
    }

    @Transactional
    public RegistrationCountResponse register(RegistrationCountRequest request) {
        return register(request, LocalDate.now());
    }

    /** Same as {@link #register(RegistrationCountRequest)} with the date to work ages out from (for tests). */
    @Transactional
    RegistrationCountResponse register(RegistrationCountRequest request, LocalDate today) {
        String emailHash = hashEmail(validEmail(request));
        List<RegistrationCountRequest.Person> people = validPeople(request, today);

        int seniors = 0;
        int pwd = 0;
        int minors = 0;
        int pregnant = 0;
        java.util.Map<String, Integer> byDisability = DisabilityType.parseBreakdown(null);
        for (var person : people) {
            Set<String> ticked = person.sectors() == null ? Set.of() : new HashSet<>(person.sectors());
            int age = Period.between(person.birthday(), today).getYears();
            if (age < MINOR_BELOW_AGE || ticked.contains("child")) {
                minors++;
            }
            if (age >= SENIOR_FROM_AGE || ticked.contains("senior")) {
                seniors++;
            }
            if (ticked.contains("pwd")) {
                pwd++;
                byDisability.merge(disabilityName(person.disabilityType()), 1, Integer::sum);
            }
            if (ticked.contains("pregnant")) {
                pregnant++;
            }
        }

        if (registrations.existsByEmailHash(emailHash)) {
            throw alreadyCounted();
        }
        BarangayDemographic target = targetRecord();
        try {
            // Flushed now so the unique email hash catches two identical requests arriving together.
            registrations.saveAndFlush(new ResidentRegistration(emailHash, target.getId(), people.size(), seniors,
                    pwd, minors, pregnant, OffsetDateTime.now()));
        } catch (DataIntegrityViolationException e) {
            throw alreadyCounted();
        }
        demographics.addCounts(target.getId(), people.size(), seniors, pwd, minors, pregnant, OffsetDateTime.now());
        if (pwd > 0) {
            java.util.Map<String, Integer> merged = DisabilityType.parseBreakdown(target.getDisabilityBreakdown());
            byDisability.forEach((type, count) -> merged.merge(type, count, Integer::sum));
            demographics.updateDisabilityBreakdown(target.getId(), DisabilityType.formatBreakdown(merged));
        }
        return new RegistrationCountResponse(people.size(), seniors, pwd, minors, pregnant);
    }

    /** The "Barangay total" record when there is one, else the first record; one is created if none exist. */
    private BarangayDemographic targetRecord() {
        List<BarangayDemographic> all = demographics.findAllByOrderByPurokNameAsc();
        return all.stream()
                .filter(record -> DEFAULT_RECORD_NAME.equalsIgnoreCase(record.getPurokName()))
                .findFirst()
                .or(() -> all.stream().findFirst())
                .orElseGet(() -> demographics.saveAndFlush(
                        new BarangayDemographic(DEFAULT_RECORD_NAME, 0, 0, 0, 0, OffsetDateTime.now())));
    }

    private static String validEmail(RegistrationCountRequest request) {
        String email = request == null || request.email() == null ? "" : request.email().trim();
        if (email.isEmpty() || email.length() > 254 || !email.contains("@")) {
            throw badRequest("A valid email is required.");
        }
        return email;
    }

    private static List<RegistrationCountRequest.Person> validPeople(RegistrationCountRequest request, LocalDate today) {
        List<RegistrationCountRequest.Person> people = request.people();
        if (people == null || people.isEmpty()) {
            throw badRequest("At least one person is required.");
        }
        if (people.size() > MAX_PEOPLE) {
            throw badRequest("At most " + MAX_PEOPLE + " people can be registered at once.");
        }
        for (var person : people) {
            if (person == null || person.birthday() == null) {
                throw badRequest("Every person needs a birthday.");
            }
            if (person.birthday().isAfter(today) || person.birthday().isBefore(today.minusYears(130))) {
                throw badRequest("A birthday is not a valid date.");
            }
            if (person.sectors() != null && !SECTORS.containsAll(person.sectors())) {
                throw badRequest("Unknown sector. Use child, senior, pwd or pregnant.");
            }
        }
        return people;
    }

    /** A valid disability type name, or OTHER when none or an unknown one was given. */
    private static String disabilityName(String value) {
        try {
            DisabilityType type = DisabilityType.parse(value);
            return type == null ? DisabilityType.OTHER.name() : type.name();
        } catch (IllegalArgumentException e) {
            return DisabilityType.OTHER.name();
        }
    }

    static String hashEmail(String email) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest(email.trim().toLowerCase(Locale.ROOT).getBytes(StandardCharsets.UTF_8));
            return java.util.HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 is not available.", e);
        }
    }

    private static ResponseStatusException alreadyCounted() {
        return new ResponseStatusException(HttpStatus.CONFLICT, "This email is already counted in the demographic records.");
    }

    private static ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
