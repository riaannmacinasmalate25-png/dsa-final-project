package com.barangay.drrm.service;

import com.barangay.drrm.catalog.ProductPool;
import com.barangay.drrm.model.Bundle;
import com.barangay.drrm.model.ReliefBatch;
import com.barangay.drrm.model.ReliefRequest;
import com.barangay.drrm.model.StockTransaction;
import com.barangay.drrm.model.TransactionType;
import com.barangay.drrm.repository.BundleRepository;
import com.barangay.drrm.repository.ReliefBundleStockRepository;
import com.barangay.drrm.repository.StockTransactionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Connects the relief queue to Inventory > Bundles.
 * Each batch gives out one kind of bundle (chosen in Distribution Configuration).
 * Marking a request as claimed takes one ready bundle and writes it to the inventory Log.
 */
@Service
public class ReliefBundleService {

    private final BundleRepository bundleRepository;
    private final ReliefBundleStockRepository stockRepository;
    private final StockTransactionRepository transactionRepository;
    private final InventoryService inventoryService;
    private final FamilyBundleService familyBundles;

    public ReliefBundleService(BundleRepository bundleRepository,
                               ReliefBundleStockRepository stockRepository,
                               StockTransactionRepository transactionRepository,
                               InventoryService inventoryService,
                               FamilyBundleService familyBundles) {
        this.bundleRepository = bundleRepository;
        this.stockRepository = stockRepository;
        this.transactionRepository = transactionRepository;
        this.inventoryService = inventoryService;
        this.familyBundles = familyBundles;
    }

    /**
     * The bundle a household gets: Small (1-3 members), Medium (4-7) or Large (8+) Family Bundle when it
     * exists in Inventory, otherwise the bundle chosen for the batch (null when neither exists).
     */
    @Transactional(readOnly = true)
    public Long bundleIdFor(ReliefRequest request, ReliefBatch batch, ReliefBatch fallbackBatch) {
        int size = request.getHouseholdSize() == null ? 1 : request.getHouseholdSize();
        return familyBundles.find(size).map(Bundle::getId)
                .orElse(batch != null && batch.getBundleId() != null ? batch.getBundleId()
                        : fallbackBatch == null ? null : fallbackBatch.getBundleId());
    }

    /** A bundle the admin can pick, with how many are ready. */
    public record BundleOption(Long id, String name, int ready) {
    }

    /** Why a claim can't go through (no bundle chosen, or none left). Shown to the admin as is. */
    public static class ClaimBlockedException extends RuntimeException {
        public ClaimBlockedException(String message) {
            super(message);
        }
    }

    @Transactional(readOnly = true)
    public List<BundleOption> options() {
        // Inventory archives bundles instead of deleting them; an archived one can't be given out.
        return bundleRepository.findAllByArchivedAtIsNull().stream()
                .sorted(Comparator.comparing(Bundle::getName, String.CASE_INSENSITIVE_ORDER))
                .map(b -> new BundleOption(b.getId(), b.getName(), b.getAssembledCount()))
                .toList();
    }

    @Transactional(readOnly = true)
    public Bundle find(Long id) {
        return id == null ? null : bundleRepository.findById(id).filter(b -> !b.isArchived()).orElse(null);
    }

    /** What a batch's bundle holds, archived ones included so past batches still read correctly. */
    public record PackageView(String name, String contents) {
    }

    @Transactional(readOnly = true)
    public PackageView describe(Long bundleId) {
        return bundleId == null ? null : bundleRepository.findById(bundleId)
                .map(b -> new PackageView(b.getName(), b.getItems().stream()
                        .map(line -> ProductPool.kgPerUnit(line.getItem()) != null
                                ? line.getQuantityRequired() + " kg " + ProductPool.bundleLabelOf(line.getItem())
                                : line.getQuantityRequired() + " × " + ProductPool.labelOf(line.getItem()))
                        .collect(Collectors.joining(", "))))
                .orElse(null);
    }

    /**
     * Takes one ready bundle for a household that just claimed. Must run inside the claim's transaction,
     * so if anything fails the bundle is not taken and the request stays unclaimed.
     *
     * @param requestBatch the batch the household registered in
     * @param currentBatch the batch open now (used when an old batch has no bundle chosen)
     */
    // noRollbackFor: a blocked claim changes nothing, and the caller turns it into a 409 message,
    // so it must not mark the caller's transaction as failed.
    @Transactional(noRollbackFor = ClaimBlockedException.class)
    public void releaseOne(ReliefRequest request, ReliefBatch requestBatch, ReliefBatch currentBatch) {
        familyBundles.ensureAll();
        Long bundleId = bundleIdFor(request, requestBatch, currentBatch);
        if (bundleId == null) {
            throw new ClaimBlockedException(
                    "There is no relief bundle to give out. Make a bundle in Inventory > Bundles (the Small, Medium and Large Family Bundles are made from it).");
        }
        Bundle bundle = find(bundleId);
        if (bundle == null) {
            throw new ClaimBlockedException(
                    "The bundle chosen for this batch was archived in Inventory. Choose another one in Distribution Configuration.");
        }
        if (stockRepository.takeOne(bundleId) == 0) {
            throw new ClaimBlockedException("No ready \"" + bundle.getName()
                    + "\" bundles are left. Assemble more in Inventory > Bundles, then mark this request as claimed.");
        }

        // Re-read: takeOne cleared the cache, so this is the count after the subtraction.
        Bundle after = bundleRepository.findById(bundleId).orElse(bundle);
        int now = after.getAssembledCount();
        String batchLabel = String.format("Batch %02d", request.batchOrFirst());
        StockTransaction tx = new StockTransaction(
                null,
                after.getBundleCode(),
                "Released to household",
                after.getId(),
                after.getName(),
                TransactionType.RELIEF_DISPATCH,
                -1,
                now + 1,
                now,
                "RELIEF_QUEUE",
                "Claimed by " + nameOf(request) + " (" + request.getDisplayReference() + "), " + batchLabel
        );
        inventoryService.enqueueTransaction(transactionRepository.save(tx));
    }

    private static String nameOf(ReliefRequest r) {
        String name = r.getRepresentativeName();
        return name == null || name.isBlank() ? "a household" : ReliefBatchService.toNameCase(name);
    }
}
