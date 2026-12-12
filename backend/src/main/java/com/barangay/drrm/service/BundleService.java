package com.barangay.drrm.service;

import com.barangay.drrm.catalog.ProductPool;
import com.barangay.drrm.dsa.BundleBottleneckCalculator;
import com.barangay.drrm.dto.BundleCreateRequest;
import com.barangay.drrm.model.Bundle;
import com.barangay.drrm.model.BundleConsumption;
import com.barangay.drrm.model.BundleItem;
import com.barangay.drrm.model.InventoryItem;
import com.barangay.drrm.model.StockTransaction;
import com.barangay.drrm.model.TransactionType;
import com.barangay.drrm.repository.BundleConsumptionRepository;
import com.barangay.drrm.repository.BundleRepository;
import com.barangay.drrm.repository.InventoryItemRepository;
import com.barangay.drrm.repository.StockTransactionRepository;
import com.barangay.drrm.util.NameFormatter;
import com.barangay.drrm.util.FieldRules;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Comparator;
import java.util.HashSet;
import java.util.Set;

/**
 * Bundles (relief kits). A bundle line names one item, but stands for its whole product pool
 * (see ProductPool): every brand of the same product counts, and assembling deducts from the
 * lots closest to expiry across those brands. What each assembly took is kept in
 * BundleConsumption, so editing or deleting a bundle returns the units to the brand and expiry
 * they came from.
 */
@Service
@Transactional
public class BundleService {

    private final BundleRepository bundleRepository;
    private final InventoryItemRepository inventoryItemRepository;
    private final InventoryService inventoryService;
    private final BundleConsumptionRepository consumptionRepository;
    private final StockTransactionRepository transactionRepository;

    public BundleService(BundleRepository bundleRepository,
                         InventoryItemRepository inventoryItemRepository,
                         InventoryService inventoryService,
                         BundleConsumptionRepository consumptionRepository,
                         StockTransactionRepository transactionRepository) {
        this.bundleRepository = bundleRepository;
        this.inventoryItemRepository = inventoryItemRepository;
        this.inventoryService = inventoryService;
        this.consumptionRepository = consumptionRepository;
        this.transactionRepository = transactionRepository;
    }

    public Bundle createBundle(BundleCreateRequest request) {
        FieldRules.thingName("Bundle name", request.getName(), true, 120);
        FieldRules.freeText("Description", request.getDescription(), false, 200);
        if (request.getName() == null || request.getName().isBlank()) {
            throw new IllegalArgumentException("Bundle name cannot be empty");
        }
        String normalizedName = NameFormatter.toUniformTitleCase(request.getName());
        if (bundleRepository.existsByNameIgnoreCaseAndArchivedAtIsNull(normalizedName)) {
            throw new IllegalArgumentException("Bundle name already exists");
        }
        // No code given: generate the next free one (BND-0001, BND-0002, ...).
        String bundleCode = request.getBundleCode() == null || request.getBundleCode().isBlank()
                ? nextBundleCode() : request.getBundleCode().trim();
        if (bundleRepository.existsByBundleCode(bundleCode)) {
            throw new IllegalArgumentException("ID already exists");
        }
        int quantity = request.getQuantity() == null ? 0 : request.getQuantity();
        if (quantity < 0) {
            throw new IllegalArgumentException("Bundle quantity cannot be negative");
        }
        if (quantity > 0 && (request.getItems() == null || request.getItems().isEmpty())) {
            throw new IllegalArgumentException("Add at least one item before assembling bundles");
        }

        Bundle bundle = new Bundle(bundleCode, normalizedName, request.getDescription());
        Bundle saved = bundleRepository.save(bundle);

        if (request.getItems() != null && !request.getItems().isEmpty()) {
            Set<String> pools = new HashSet<>();
            for (BundleCreateRequest.BundleItemRequest itemReq : request.getItems()) {
                if (itemReq.getItemId() == null || itemReq.getQuantityRequired() == null || itemReq.getQuantityRequired() <= 0)
                    throw new IllegalArgumentException("Each bundle item requires an item ID and a positive quantity");
                InventoryItem item = inventoryItemRepository.findById(itemReq.getItemId())
                        .orElseThrow(() -> new IllegalArgumentException("Component item not found with ID: " + itemReq.getItemId()));
                if (item.isDeleted()) throw new IllegalArgumentException("Archived inventory items cannot be added to bundles");
                // Two brands of one product are the same bundle line.
                if (!pools.add(ProductPool.bundleKeyOf(item)))
                    throw new IllegalArgumentException("A bundle recipe cannot contain the same product more than once: " + ProductPool.bundleLabelOf(item));

                BundleItem bundleItem = new BundleItem(saved, item, itemReq.getQuantityRequired());
                saved.addItem(bundleItem);
            }
            saved = bundleRepository.save(saved);
        }

        // Assemble the requested number of kits right away. If stock is short this throws
        // IllegalStateException and the whole creation is rolled back.
        if (quantity > 0) {
            assembleKits(saved.getId(), quantity);
        }

        return saved;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getAllBundlesWithCalculations() {
        List<Bundle> bundles = bundleRepository.findAllByArchivedAtIsNull();
        List<Map<String, Object>> results = new ArrayList<>();

        // Unexpired stock per product pool, computed once for all bundles.
        Map<String, Integer> poolStock = new HashMap<>();
        for (InventoryItem item : inventoryItemRepository.findAllByDeletedFalse()) {
            poolStock.merge(ProductPool.bundleKeyOf(item), InventoryService.bundleUsableStockOf(item), Integer::sum);
        }

        for (Bundle bundle : bundles) {
            Map<String, Object> map = new HashMap<>();
            map.put("id", bundle.getId());
            map.put("bundleCode", bundle.getBundleCode());
            map.put("name", bundle.getName());
            map.put("description", bundle.getDescription());
            map.put("createdAt", bundle.getCreatedAt());
            map.put("assembledCount", bundle.getAssembledCount());

            // Run DSA Bottleneck Algorithm over pooled stock (all brands of each line's product).
            BundleBottleneckCalculator.BottleneckResult calculation = BundleBottleneckCalculator.calculate(
                    bundle.getItems(),
                    line -> poolStock.getOrDefault(ProductPool.bundleKeyOf(line.getItem()), 0),
                    line -> ProductPool.bundleLabelOf(line.getItem()));

            map.put("maxProducibleKits", calculation.getMaxProducibleKits());
            map.put("bottleneckItemId", calculation.getBottleneckItemId());
            map.put("bottleneckItemName", calculation.getBottleneckItemName());
            map.put("bottleneckAvailable", calculation.getAvailableQuantity());
            map.put("bottleneckRequiredPerKit", calculation.getRequiredPerKit());
            map.put("recipeItems", bundle.getItems());

            // Per line: the product (brand-free) and its stock across brands.
            List<Map<String, Object>> recipePools = new ArrayList<>();
            for (BundleItem line : bundle.getItems()) {
                Map<String, Object> pool = new LinkedHashMap<>();
                pool.put("itemId", line.getItem().getId());
                pool.put("label", ProductPool.bundleLabelOf(line.getItem()));
                pool.put("unit", ProductPool.bundleUnitOf(line.getItem()));
                pool.put("quantityRequired", line.getQuantityRequired());
                pool.put("usableStock", poolStock.getOrDefault(ProductPool.bundleKeyOf(line.getItem()), 0));
                recipePools.add(pool);
            }
            map.put("recipePools", recipePools);

            results.add(map);
        }

        return results;
    }

    /**
     * Grants 1 assembled relief bundle to 1 family when a relief request is claimed.
     * Decrements {@code assembledCount} by 1 on the first available assembled bundle and logs a RELIEF_DISPATCH transaction.
     */
    public Bundle grantOneReliefBundle(String referenceNumber, String representativeName) {
        Bundle available = bundleRepository.findAll().stream()
                .filter(b -> b.getAssembledCount() > 0)
                .min(Comparator.comparing(Bundle::getId))
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "No assembled relief bundles are available in inventory. Assemble at least 1 bundle before granting relief goods."
                ));

        int prevAssembled = available.getAssembledCount();
        int nextAssembled = prevAssembled - 1;
        available.setAssembledCount(nextAssembled);
        Bundle savedBundle = bundleRepository.save(available);

        String refLabel = referenceNumber != null && !referenceNumber.isBlank() ? referenceNumber : "N/A";
        String repLabel = representativeName != null && !representativeName.isBlank() ? representativeName : "Household";
        StockTransaction tx = new StockTransaction(
                null,
                available.getBundleCode(),
                available.getName(),
                available.getId(),
                available.getName(),
                TransactionType.RELIEF_DISPATCH,
                -1,
                prevAssembled,
                nextAssembled,
                "RELIEF_QUEUE",
                "Granted 1 relief bundle to family " + refLabel + " (" + repLabel + ")"
        );
        StockTransaction savedTx = transactionRepository.save(tx);
        inventoryService.enqueueTransaction(savedTx);

        return savedBundle;
    }

    /** The first free code of the form BND-0001, counting up from the number of bundles. */
    private String nextBundleCode() {
        long n = bundleRepository.count() + 1;
        String code = String.format("BND-%04d", n);
        while (bundleRepository.existsByBundleCode(code)) {
            code = String.format("BND-%04d", ++n);
        }
        return code;
    }

    public Map<String, Object> assembleKits(Long bundleId, int kitsToAssemble) {
        if (kitsToAssemble <= 0) {
            throw new IllegalArgumentException("Kits to assemble must be greater than zero");
        }

        Bundle bundle = bundleRepository.findById(bundleId)
                .orElseThrow(() -> new IllegalArgumentException("Bundle not found with ID: " + bundleId));

        // Validate stock availability across each line's product pool before touching anything.
        List<BundleItem> orderedItems = bundle.getItems().stream()
                .sorted(Comparator.comparing(bi -> bi.getItem().getId())).toList();
        for (BundleItem bi : orderedItems) {
            int requiredTotal = required(bi, kitsToAssemble);
            int available = inventoryService.getPoolUsableStock(bi.getItem());
            if (available < requiredTotal) {
                throw new IllegalStateException("Insufficient stock for '" + ProductPool.bundleLabelOf(bi.getItem()) +
                        "'. Required: " + requiredTotal + ", Available unexpired (all brands): " + available);
            }
        }

        // Deduct first-expiry-first-out across brands and remember where each unit came from.
        for (BundleItem bi : orderedItems) {
            List<InventoryService.PoolDraw> draws = inventoryService.deductFromPool(bi.getItem(), required(bi, kitsToAssemble),
                    TransactionType.KIT_ASSEMBLY, "KIT_ASSEMBLY",
                    "Deducted components to assemble " + kitsToAssemble + " package(s) of " + bundle.getName(),
                    bundle.getId(), bundle.getName());
            recordDraws(bundle.getId(), bi.getItem().getId(), draws);
        }

        bundle.setAssembledCount(bundle.getAssembledCount() + kitsToAssemble);
        bundleRepository.save(bundle);

        Map<String, Object> response = new HashMap<>();
        response.put("bundleId", bundle.getId());
        response.put("assembledCount", bundle.getAssembledCount());
        response.put("bundleName", bundle.getName());
        response.put("kitsAssembled", kitsToAssemble);
        response.put("status", "SUCCESS");

        return response;
    }

    public Bundle updateBundle(Long id, BundleCreateRequest request) {
        FieldRules.thingName("Bundle name", request.getName(), false, 120);
        FieldRules.freeText("Description", request.getDescription(), false, 200);
        Bundle bundle = bundleRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Bundle not found with ID: " + id));

        if (request.getName() != null && !request.getName().isBlank()) {
            String normalizedName = NameFormatter.toUniformTitleCase(request.getName());
            if (bundleRepository.existsByNameIgnoreCaseAndIdNotAndArchivedAtIsNull(normalizedName, id)) {
                throw new IllegalArgumentException("Bundle name already exists");
            }
            bundle.setName(normalizedName);
        }
        if (request.getDescription() != null) {
            bundle.setDescription(request.getDescription());
        }
        if (request.getItems() != null) {
            int assembled = bundle.getAssembledCount();
            // Lines are matched by product pool, so picking another brand of the same product is no change.
            Map<String, BundleItem> oldLines = new LinkedHashMap<>();
            for (BundleItem existing : bundle.getItems()) {
                if (existing.getItem() != null) oldLines.put(ProductPool.bundleKeyOf(existing.getItem()), existing);
            }

            Map<String, Integer> newQuantities = new LinkedHashMap<>();
            Map<String, InventoryItem> newLineItems = new LinkedHashMap<>();
            for (BundleCreateRequest.BundleItemRequest itemReq : request.getItems()) {
                if (itemReq.getItemId() == null || itemReq.getQuantityRequired() == null || itemReq.getQuantityRequired() <= 0) {
                    throw new IllegalArgumentException("Item quantity per bundle must be greater than zero");
                }
                InventoryItem item = inventoryItemRepository.findById(itemReq.getItemId())
                        .orElseThrow(() -> new IllegalArgumentException("Component item not found with ID: " + itemReq.getItemId()));
                String pool = ProductPool.bundleKeyOf(item);
                if (newQuantities.containsKey(pool)) {
                    throw new IllegalArgumentException("A bundle recipe cannot contain the same product more than once: " + ProductPool.bundleLabelOf(item));
                }
                BundleItem oldLine = oldLines.get(pool);
                // Keep the existing line's item so its consumption records still match.
                InventoryItem lineItem = oldLine != null ? oldLine.getItem() : item;
                if (oldLine == null && item.isDeleted()) {
                    throw new IllegalArgumentException("Archived inventory items cannot be added to bundles");
                }
                int oldPerBundle = oldLine != null ? oldLine.getQuantityRequired() : 0;
                if (assembled == 0 && itemReq.getQuantityRequired() > oldPerBundle) {
                    int available = inventoryService.getPoolUsableStock(lineItem);
                    if (available < itemReq.getQuantityRequired()) {
                        throw new IllegalStateException("Insufficient stock for '" + ProductPool.bundleLabelOf(lineItem) +
                                "'. Required: " + itemReq.getQuantityRequired() + ", Available unexpired (all brands): " + available);
                    }
                }
                newQuantities.put(pool, itemReq.getQuantityRequired());
                newLineItems.put(pool, lineItem);
            }

            if (assembled > 0) {
                Set<String> allPools = new HashSet<>(oldLines.keySet());
                allPools.addAll(newQuantities.keySet());

                for (String pool : allPools) {
                    BundleItem oldLine = oldLines.get(pool);
                    int oldPerBundle = oldLine != null ? oldLine.getQuantityRequired() : 0;
                    int newPerBundle = newQuantities.getOrDefault(pool, 0);
                    int deltaPerBundle = newPerBundle - oldPerBundle;
                    if (deltaPerBundle == 0) {
                        continue;
                    }

                    InventoryItem lineItem = oldLine != null ? oldLine.getItem() : newLineItems.get(pool);
                    int stockDelta;
                    try { stockDelta = Math.multiplyExact(-deltaPerBundle, assembled); }
                    catch (ArithmeticException e) { throw new IllegalArgumentException("Requested bundle quantity is too large"); }
                    String remarks;
                    if (newPerBundle == 0) {
                        remarks = "Returned " + stockDelta + " unit(s) after removing item from bundle: " + bundle.getName();
                    } else if (stockDelta > 0) {
                        remarks = "Returned " + stockDelta + " unused unit(s) after reducing per-bundle quantity in " + bundle.getName();
                    } else {
                        remarks = "Deducted " + (-stockDelta) + " unit(s) after updating per-bundle quantity in " + bundle.getName();
                    }

                    if (stockDelta < 0) {
                        List<InventoryService.PoolDraw> draws = inventoryService.deductFromPool(lineItem, -stockDelta,
                                TransactionType.KIT_ASSEMBLY, "BUNDLE_UPDATE", remarks, bundle.getId(), bundle.getName());
                        recordDraws(bundle.getId(), lineItem.getId(), draws);
                    } else {
                        returnUnits(bundle, lineItem, stockDelta, "BUNDLE_UPDATE", remarks);
                    }
                }
            }

            bundle.getItems().clear();
            for (Map.Entry<String, Integer> line : newQuantities.entrySet()) {
                bundle.addItem(new BundleItem(bundle, newLineItems.get(line.getKey()), line.getValue()));
            }
        }
        return bundleRepository.save(bundle);
    }

    public void deleteBundle(Long id) {
        Bundle bundle = bundleRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Bundle not found with ID: " + id));

        int assembledCount = bundle.getAssembledCount();
        if (assembledCount > 0) {
            for (BundleItem bi : bundle.getItems()) {
                returnUnits(bundle, bi.getItem(), required(bi, assembledCount), "BUNDLE_ARCHIVE",
                        "Returned to stock from archived ready bundle: " + bundle.getName() + " (" + assembledCount + " bundle(s))");
            }
        }

        consumptionRepository.deleteByBundleId(bundle.getId());
        bundle.setAssembledCount(0);
        bundle.setArchivedAt(java.time.OffsetDateTime.now());
        bundleRepository.save(bundle);
    }

    /** Archived bundles with their recipes, most recently archived first. */
    @Transactional(readOnly = true)
    public List<Map<String, Object>> getArchivedBundles() {
        List<Map<String, Object>> results = new ArrayList<>();
        for (Bundle bundle : bundleRepository.findAllByArchivedAtIsNotNullOrderByArchivedAtDesc()) {
            Map<String, Object> map = new HashMap<>();
            map.put("id", bundle.getId());
            map.put("bundleCode", bundle.getBundleCode());
            map.put("name", bundle.getName());
            map.put("description", bundle.getDescription());
            map.put("archivedAt", bundle.getArchivedAt());
            map.put("itemCount", bundle.getItems().size());
            results.add(map);
        }
        return results;
    }

    /** Recovers an archived bundle with its recipe (0 ready kits; assemble again to make more). */
    public Bundle restoreBundle(Long id) {
        Bundle bundle = bundleRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Bundle not found with ID: " + id));
        if (!bundle.isArchived()) return bundle;
        if (bundleRepository.existsByNameIgnoreCaseAndIdNotAndArchivedAtIsNull(bundle.getName(), id)) {
            throw new IllegalArgumentException("An active bundle is already named \"" + bundle.getName() + "\"; rename it first");
        }
        bundle.setArchivedAt(null);
        return bundleRepository.save(bundle);
    }

    private static int required(BundleItem line, int kits) {
        try { return Math.multiplyExact(line.getQuantityRequired(), kits); }
        catch (ArithmeticException e) { throw new IllegalArgumentException("Requested bundle quantity is too large"); }
    }

    private void recordDraws(Long bundleId, Long componentItemId, List<InventoryService.PoolDraw> draws) {
        for (InventoryService.PoolDraw draw : draws) {
            consumptionRepository.save(new BundleConsumption(bundleId, componentItemId, draw.itemId(),
                    draw.expirationDate(), draw.quantity()));
        }
    }

    /**
     * Returns units of a bundle line to the brands and expiry dates they were taken from, newest
     * draw first. Units without a record (bundles assembled before draws were recorded) go back to
     * the line's item with its earliest expiration, as before.
     */
    private void returnUnits(Bundle bundle, InventoryItem lineItem, int quantity, String source, String remarks) {
        // quantity is in bundle units (kg for rice); each draw is in its source item's own units.
        int remaining = quantity;
        // Loose rice rows that got rice back; whole sacks' worth is re-sealed into sacks at the end.
        Set<Long> looseRows = new java.util.LinkedHashSet<>();
        for (BundleConsumption draw : consumptionRepository.findByBundleIdAndComponentItemIdOrderByIdDesc(bundle.getId(), lineItem.getId())) {
            if (remaining == 0) break;
            InventoryItem drawn = inventoryItemRepository.findById(draw.getSourceItemId()).orElse(null);
            int perUnit = drawn == null ? 1 : ProductPool.bundleUnitsPer(drawn);
            int back = Math.min(draw.getQuantity(), remaining / perUnit);
            if (back > 0) {
                inventoryService.returnStock(draw.getSourceItemId(), back, draw.getExpirationDate(), TransactionType.ADD_STOCK,
                        source, remarks, bundle.getId(), bundle.getName());
                remaining -= back * perUnit;
                shrinkDraw(draw, back);
                if (InventoryService.isLooseRice(drawn)) looseRows.add(drawn.getId());
            }
            // Rice: less than one drawn sack comes back. It returns as loose kg, and the bundle keeps the
            // rest of that sack as loose kg drawn from the same expiry.
            if (remaining > 0 && remaining < perUnit && draw.getQuantity() > 0) {
                Long looseId = inventoryService.returnLooseRice(draw.getSourceItemId(), remaining, draw.getExpirationDate(),
                        source, remarks, bundle.getId(), bundle.getName());
                consumptionRepository.save(new BundleConsumption(bundle.getId(), lineItem.getId(), looseId,
                        draw.getExpirationDate(), perUnit - remaining));
                looseRows.add(looseId);
                shrinkDraw(draw, 1);
                remaining = 0;
            }
        }
        if (remaining > 0) {
            int perUnit = ProductPool.bundleUnitsPer(lineItem);
            int whole = remaining / perUnit;
            if (whole > 0) {
                inventoryService.returnStock(lineItem.getId(), whole, TransactionType.ADD_STOCK, source, remarks,
                        bundle.getId(), bundle.getName());
            }
            if (remaining % perUnit > 0) {
                looseRows.add(inventoryService.returnLooseRice(lineItem.getId(), remaining % perUnit, null, source, remarks,
                        bundle.getId(), bundle.getName()));
            }
        }
        for (Long looseId : looseRows) inventoryService.resealLooseRice(looseId, bundle.getId(), bundle.getName());
    }

    /** Takes units off a consumption record, deleting it when none are left. */
    private void shrinkDraw(BundleConsumption draw, int units) {
        if (units >= draw.getQuantity()) {
            consumptionRepository.delete(draw);
            draw.setQuantity(0);
        } else {
            draw.setQuantity(draw.getQuantity() - units);
            consumptionRepository.save(draw);
        }
    }

    /**
     * Rice lines saved before rice was bundled by weight count sacks; this turns them into kg once
     * (2 × 3 kg sacks becomes 6 kg). Converted lines are marked kg, so they are left alone after that.
     */
    @EventListener(ApplicationReadyEvent.class)
    public void convertRiceLinesToKg() {
        inventoryService.archiveEmptyLooseRice();
        for (Bundle bundle : bundleRepository.findAll()) {
            boolean changed = false;
            for (BundleItem line : bundle.getItems()) {
                if (line.getQuantityUnit() != null || line.getItem() == null) continue;
                Integer kg = ProductPool.kgPerUnit(line.getItem());
                if (kg == null) continue;
                line.setQuantityRequired(line.getQuantityRequired() * kg);
                line.setQuantityUnit("kg");
                changed = true;
            }
            if (changed) bundleRepository.save(bundle);
        }
    }
}
