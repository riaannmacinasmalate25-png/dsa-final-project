package com.barangay.drrm.service;

import com.barangay.drrm.dto.BundleCreateRequest;
import com.barangay.drrm.model.Bundle;
import com.barangay.drrm.model.BundleItem;
import com.barangay.drrm.repository.BundleRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.Comparator;
import java.util.List;
import java.util.Optional;

/**
 * The three family-size bundles relief goes out in: 1-3 members Small, 4-7 Medium, 8 or more Large.
 * A missing one is made in Inventory > Bundles by scaling an existing bundle 1x, 2x and 3x.
 */
@Service
public class FamilyBundleService {

    private static final Logger log = LoggerFactory.getLogger(FamilyBundleService.class);

    public static final String SMALL = "Small Family Bundle";
    public static final String MEDIUM = "Medium Family Bundle";
    public static final String LARGE = "Large Family Bundle";

    private final BundleRepository bundleRepository;
    private final BundleService bundleService;

    private final PlatformTransactionManager transactions;

    public FamilyBundleService(BundleRepository bundleRepository, BundleService bundleService,
                               PlatformTransactionManager transactions) {
        this.transactions = transactions;
        this.bundleRepository = bundleRepository;
        this.bundleService = bundleService;
    }

    public static String nameFor(int familySize) {
        return familySize >= 8 ? LARGE : familySize >= 4 ? MEDIUM : SMALL;
    }

    private static boolean isFamilyBundle(Bundle b) {
        return SMALL.equalsIgnoreCase(b.getName()) || MEDIUM.equalsIgnoreCase(b.getName()) || LARGE.equalsIgnoreCase(b.getName());
    }

    /** The active bundle for this family size, or empty when it does not exist yet. */
    @Transactional(readOnly = true)
    public Optional<Bundle> find(int familySize) {
        String name = nameFor(familySize);
        return bundleRepository.findAllByArchivedAtIsNull().stream()
                .filter(b -> name.equalsIgnoreCase(b.getName())).findFirst();
    }

    // A TransactionTemplate, not @Transactional: calling ensureAll from here skips the proxy, and a failed
    // commit must stay inside this try so it can never stop the app from starting.
    @EventListener(ApplicationReadyEvent.class)
    public void ensureOnStartup() {
        try {
            new TransactionTemplate(transactions).executeWithoutResult(status -> ensureAll());
        } catch (RuntimeException e) {
            log.warn("Could not create the family bundles: {}", e.getMessage());
        }
    }

    /** Creates whichever of Small, Medium and Large is missing. Does nothing when there is no bundle to scale. */
    @Transactional
    public void ensureAll() {
        List<Bundle> active = bundleRepository.findAllByArchivedAtIsNull();
        Bundle source = active.stream()
                .filter(b -> !isFamilyBundle(b) && b.getItems().stream().anyMatch(i -> !i.getItem().isDeleted()))
                .min(Comparator.comparing(Bundle::getId))
                .orElse(null);
        if (source == null) return;
        String[] names = {SMALL, MEDIUM, LARGE};
        for (int i = 0; i < names.length; i++) {
            String name = names[i];
            if (active.stream().anyMatch(b -> name.equalsIgnoreCase(b.getName()))) continue;
            int factor = i + 1;
            BundleCreateRequest request = new BundleCreateRequest();
            request.setName(name);
            request.setDescription("For families of " + (i == 0 ? "1 to 3" : i == 1 ? "4 to 7" : "8 or more")
                    + " members. " + factor + "x the contents of " + source.getName() + ".");
            request.setItems(source.getItems().stream()
                    .filter(line -> !line.getItem().isDeleted())
                    .map(line -> line(line, factor))
                    .toList());
            bundleService.createBundle(request);
        }
    }

    private static BundleCreateRequest.BundleItemRequest line(BundleItem from, int factor) {
        BundleCreateRequest.BundleItemRequest line = new BundleCreateRequest.BundleItemRequest();
        line.setItemId(from.getItem().getId());
        line.setQuantityRequired(from.getQuantityRequired() * factor);
        return line;
    }
}
