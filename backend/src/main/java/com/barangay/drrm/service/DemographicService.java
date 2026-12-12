package com.barangay.drrm.service;

import com.barangay.drrm.dto.DemographicRequest;
import com.barangay.drrm.dto.DemographicResponse;
import com.barangay.drrm.dto.DemographicSummary;
import com.barangay.drrm.model.BarangayDemographic;
import com.barangay.drrm.repository.BarangayDemographicRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.OffsetDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;

@Service
public class DemographicService {

    private final BarangayDemographicRepository repository;

    public DemographicService(BarangayDemographicRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<DemographicResponse> findAll() {
        return repository.findAllByOrderByPurokNameAsc().stream().map(DemographicResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public DemographicResponse findById(Long id) {
        return DemographicResponse.from(getOrThrow(id));
    }

    @Transactional(readOnly = true)
    public DemographicSummary summary() {
        List<DemographicResponse> all = findAll();
        OffsetDateTime asOf = all.stream()
                .map(DemographicResponse::updatedAt)
                .filter(Objects::nonNull)
                .max(Comparator.naturalOrder())
                .orElse(null);
        return new DemographicSummary(
                all.size(),
                all.stream().mapToInt(DemographicResponse::totalPopulation).sum(),
                all.stream().mapToInt(DemographicResponse::seniorCitizens).sum(),
                all.stream().mapToInt(DemographicResponse::pwdCount).sum(),
                all.stream().mapToInt(DemographicResponse::infantsToddlers).sum(),
                all.stream().mapToInt(DemographicResponse::pregnantWomen).sum(),
                asOf,
                sumBreakdowns(all));
    }

    private static java.util.Map<String, Integer> sumBreakdowns(List<DemographicResponse> all) {
        java.util.Map<String, Integer> total = com.barangay.drrm.model.DisabilityType.parseBreakdown(null);
        for (DemographicResponse record : all) {
            record.disabilityBreakdown().forEach((type, count) -> total.merge(type, count, Integer::sum));
        }
        return total;
    }

    @Transactional
    public DemographicResponse update(Long id, DemographicRequest request) {
        BarangayDemographic entity = getOrThrow(id);
        String name = validate(request);
        if (repository.existsByPurokNameIgnoreCaseAndIdNot(name, id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A record for \"" + name + "\" already exists.");
        }
        apply(entity, name, request);
        return DemographicResponse.from(repository.saveAndFlush(entity));
    }

    private BarangayDemographic getOrThrow(Long id) {
        return repository.findById(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "No demographic record with id " + id + "."));
    }

    private static void apply(BarangayDemographic entity, String name, DemographicRequest request) {
        entity.setPurokName(name);
        entity.setTotalPopulation(request.totalPopulation());
        entity.setSeniorCitizens(request.seniorCitizens());
        entity.setPwdCount(request.pwdCount());
        // Infants and minors (stored as infantsToddlers). Optional: a missing value keeps what is stored,
        // lowered to the new total if needed so it can't be more than the whole population.
        if (request.infantsToddlers() != null) {
            entity.setInfantsToddlers(request.infantsToddlers());
        } else if (entity.getInfantsToddlers() != null && entity.getInfantsToddlers() > request.totalPopulation()) {
            entity.setInfantsToddlers(request.totalPopulation());
        }
        entity.setPregnantWomen(request.pregnantWomen());
    }

    /** Checks the request and returns the trimmed purok name. */
    private static String validate(DemographicRequest request) {
        if (request == null) {
            throw badRequest("Request body is required.");
        }
        String name = request.purokName() == null ? "" : request.purokName().trim();
        if (name.isEmpty()) {
            throw badRequest("Purok name is required.");
        }
        if (name.length() > 255) {
            throw badRequest("Purok name must be 255 characters or fewer.");
        }
        int total = requireCount("Total population", request.totalPopulation());
        int seniors = requireCount("Senior citizens", request.seniorCitizens());
        int pwd = requireCount("Persons with disability", request.pwdCount());
        int pregnant = requireCount("Pregnant women", request.pregnantWomen());
        var groups = new java.util.ArrayList<>(List.of(
                new Group("Senior citizens", seniors),
                new Group("Persons with disability", pwd),
                new Group("Pregnant women", pregnant)));
        if (request.infantsToddlers() != null) {
            groups.add(new Group("Infants and minors", requireCount("Infants and minors", request.infantsToddlers())));
        }
        for (var group : groups) {
            if (group.count() > total) {
                throw badRequest(group.label() + " (" + group.count() + ") cannot be more than the total population (" + total + ").");
            }
        }
        return name;
    }

    private record Group(String label, int count) {
    }

    private static int requireCount(String label, Integer value) {
        if (value == null) {
            throw badRequest(label + " is required.");
        }
        if (value < 0) {
            throw badRequest(label + " cannot be negative.");
        }
        return value;
    }

    private static ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
