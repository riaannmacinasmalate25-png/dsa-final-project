package com.barangay.drrm.controller;

import com.barangay.drrm.dto.DemographicRequest;
import com.barangay.drrm.dto.DemographicResponse;
import com.barangay.drrm.dto.DemographicSummary;
import com.barangay.drrm.service.DemographicService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Per-purok population records and barangay-wide totals. */
@RestController
@RequestMapping("/api/demographics")
public class DemographicController {

    private final DemographicService service;

    public DemographicController(DemographicService service) {
        this.service = service;
    }

    @GetMapping
    public List<DemographicResponse> list() {
        return service.findAll();
    }

    @GetMapping("/summary")
    public DemographicSummary summary() {
        return service.summary();
    }

    @GetMapping("/{id}")
    public DemographicResponse get(@PathVariable Long id) {
        return service.findById(id);
    }

    // Reading is public (the dashboard shows it to everyone); editing needs a signed-in admin.
    // Records can only be edited here, not added or deleted.
    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public DemographicResponse update(@PathVariable Long id, @RequestBody DemographicRequest request) {
        return service.update(id, request);
    }

}
