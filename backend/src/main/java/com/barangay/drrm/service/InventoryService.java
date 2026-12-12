package com.barangay.drrm.service;

import com.barangay.drrm.catalog.CatalogPresets;
import com.barangay.drrm.catalog.CategorySchema;
import com.barangay.drrm.catalog.ItemSpecValidator;
import com.barangay.drrm.catalog.ProductPool;
import com.barangay.drrm.dsa.AuditCircularQueue;
import com.barangay.drrm.dsa.ExpirationPriorityQueue;
import com.barangay.drrm.dsa.ItemSearchTrie;
import com.barangay.drrm.dsa.RestockUrgencyHeap;
import com.barangay.drrm.dto.DashboardSummaryResponse;
import com.barangay.drrm.dto.ItemCreateRequest;
import com.barangay.drrm.dto.ItemUpdateRequest;
import com.barangay.drrm.dto.QuantityUnit;
import com.barangay.drrm.dto.StockAdjustmentRequest;
import com.barangay.drrm.model.Bundle;
import com.barangay.drrm.model.InventoryItem;
import com.barangay.drrm.model.StockLot;
import com.barangay.drrm.model.SkuSequence;
import com.barangay.drrm.model.CategoryOption;
import com.barangay.drrm.model.ArchivedItemRecord;
import com.barangay.drrm.model.ItemCategory;
import com.barangay.drrm.model.ItemStatus;
import com.barangay.drrm.model.StockTransaction;
import com.barangay.drrm.model.TransactionType;
import com.barangay.drrm.repository.BundleRepository;
import com.barangay.drrm.repository.InventoryItemRepository;
import com.barangay.drrm.repository.StockTransactionRepository;
import com.barangay.drrm.repository.StockLotRepository;
import com.barangay.drrm.repository.SkuSequenceRepository;
import com.barangay.drrm.repository.CategoryOptionRepository;
import com.barangay.drrm.repository.ArchivedItemRecordRepository;
import com.barangay.drrm.util.ExcelExportUtil;
import com.barangay.drrm.util.NameFormatter;
import com.barangay.drrm.util.FieldRules;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.time.Year;

@Service
@Transactional
public class InventoryService {

    private final InventoryItemRepository itemRepository;
    private final StockTransactionRepository transactionRepository;
    private final BundleRepository bundleRepository;
    private final StockLotRepository stockLotRepository;
    private final SkuSequenceRepository skuSequenceRepository;
    private final CategoryOptionRepository categoryOptionRepository;
    private final ArchivedItemRecordRepository archivedItemRecordRepository;

    private final ItemSearchTrie searchTrie = new ItemSearchTrie();
    private final AuditCircularQueue recentTransactionsQueue = new AuditCircularQueue(50);

    // Tells other features (Manage Sponsors) when stock is edited here, without them depending on each other.
    private final ApplicationEventPublisher events;

    @Autowired
    public InventoryService(InventoryItemRepository itemRepository, StockTransactionRepository transactionRepository,
                            BundleRepository bundleRepository,
                            StockLotRepository stockLotRepository, SkuSequenceRepository skuSequenceRepository,
                            CategoryOptionRepository categoryOptionRepository,
                            ArchivedItemRecordRepository archivedItemRecordRepository,
                            ApplicationEventPublisher events) {
        this.events = events;
        this.itemRepository = itemRepository;
        this.transactionRepository = transactionRepository;
        this.bundleRepository = bundleRepository;
        this.stockLotRepository = stockLotRepository;
        this.skuSequenceRepository = skuSequenceRepository;
        this.categoryOptionRepository = categoryOptionRepository;
        this.archivedItemRecordRepository = archivedItemRecordRepository;
    }

    @PostConstruct
    public void init() {
        dropStaleEnumChecks();
        itemRepository.clearRemovedDeployedStatus();
        migrateLegacyCategories();
        seedCategoryOptions();
        for (ItemCategory category : ItemCategory.values()) {
            if (!category.isLegacy()) pruneUnusedOptions(category);
        }
        // Warm up the Trie index from the database on startup
        List<InventoryItem> allItems = itemRepository.findAllByDeletedFalse();
        for (InventoryItem item : allItems) {
            migrateLegacyStock(item);
            indexItem(item);
        }
        // Product totals and statuses (also catches rows that expired since the last run).
        refreshAllProducts();

        // Warm up the in-memory circular queue with the latest 50 transactions
        List<StockTransaction> recent = transactionRepository.findTop50ByOrderByTimestampDesc();
        for (int i = recent.size() - 1; i >= 0; i--) {
            recentTransactionsQueue.enqueue(recent.get(i));
        }
    }

    /** Same rules as the item form: the name and supplier have to be real text, and the numbers in range. */
    private static void checkItemText(String name, String supplier, Integer quantity, Integer threshold) {
        FieldRules.thingName("Item name", name, true, 120);
        FieldRules.thingName("Supplier", supplier, false, 120);
        if (quantity != null) FieldRules.wholeNumber("Stock", quantity, 0, 9_999_999);
        if (threshold != null) FieldRules.wholeNumber("Low stock threshold", threshold, 0, 9_999_999);
    }

    public InventoryItem createItem(ItemCreateRequest request) {
        checkItemText(request.getName(), request.getSupplier(), request.getQuantity(), request.getLowStockThreshold());
        if (request.getCategory() == null) throw new IllegalArgumentException("Item category is required");
        if (request.getName() == null || request.getName().isBlank()) throw new IllegalArgumentException("Item name cannot be empty");
        ItemCategory category = normalizeLegacyCategory(request.getCategory(), request.getName(), request.getSubcategory(),
                request.getProductType(), request.getProductVariant());
        if (request.getSupplier() == null || request.getSupplier().isBlank()) {
            throw new IllegalArgumentException("Supplier is required");
        }
        String name = NameFormatter.toUniformTitleCase(request.getName());

        // Build the product spec first: required levels and packaging depend on category + base unit.
        InventoryItem spec = new InventoryItem();
        spec.setName(name);
        spec.setCategory(category);
        spec.setUnit(request.getUnit());
        spec.setSupplier(request.getSupplier().trim());
        spec.setLowStockThreshold(request.getLowStockThreshold());
        spec.setMaximumStock(request.getMaximumStock());
        applySpec(spec, request.getSubcategory(), request.getProductType(), request.getProductVariant(), request.getBrand(),
                request.getPackageSize(), request.getPackageSizeUnit(), request.getContainerType(), request.getUnitsPerContainer(),
                request.getPiecesPerUnit(), request.getSize(), request.getWidthMeters(), request.getLengthMeters());
        ItemSpecValidator.normalize(spec);
        ItemSpecValidator.validate(spec);

        int quantity = toBaseUnits(spec, request.getQuantity() == null ? 0 : request.getQuantity(), request.getQuantityUnit());
        validateStockFields(quantity, spec.getMaximumStock(), spec.getPackageSize(), spec.getPackageSizeUnit());
        if (quantity > 0 && request.getExpirationDate() != null && !request.getExpirationDate().isAfter(LocalDate.now())) {
            throw new IllegalArgumentException("Received stock must not already be expired");
        }
        if (category.requiresExpiration() && request.getExpirationDate() == null) {
            throw new IllegalArgumentException("Expiration date is required for Food, Beverages and Medicine items");
        }

        // Every supply is its own catalogue row, even when the product already exists: each row keeps
        // its own supplier and expiry. Rows of one product share a threshold and a status (see
        // refreshProductStock); bundles pool them across brands (ProductPool).
        // The exact same supply again (same product, supplier and expiry) adds to its existing row.
        spec.setExpirationDate(request.getExpirationDate());
        var sameSupplyRow = itemRepository.findByDeletedFalseAndCategoryAndNameIgnoreCase(category, name).stream()
                .filter(other -> sameSupply(other, spec)).findFirst();
        if (sameSupplyRow.isPresent()) {
            if (quantity <= 0) {
                throw new IllegalArgumentException("This supply already exists: " + sameSupplyRow.get().getDisplayName()
                        + " (SKU " + sameSupplyRow.get().getSku() + "). Enter a quantity greater than 0 to add to it");
            }
            return addToSupply(sameSupplyRow.get().getId(), quantity, spec.getLowStockThreshold());
        }

        // SKU prefix: most specific classification the category has (e.g. "Corned Beef", "Tarpaulin").
        String skuBasis = nonBlank(spec.getProductType(), nonBlank(spec.getSubcategory(), name));
        spec.setSku(generateSku(category, skuBasis));
        spec.setQuantity(quantity);
        spec.setExpirationDate(request.getExpirationDate());
        spec.recalculateStatus();

        InventoryItem item = spec;
        rememberOptions(item);
        InventoryItem saved = itemRepository.save(item);
        if (saved.getQuantity() > 0) {
            addStockLot(saved, saved.getQuantity(), saved.getExpirationDate());
            updateEarliestExpiration(saved);
        }

        // Record initial stock transaction
        StockTransaction tx = new StockTransaction(
                saved.getId(),
                saved.getSku(),
                saved.getName(),
                null,
                null,
                TransactionType.ADD_STOCK,
                saved.getQuantity(),
                0,
                saved.getQuantity(),
                "INVENTORY_INIT",
                "Registered new relief good into stockpile"
        );
        StockTransaction savedTx = transactionRepository.save(tx);
        recentTransactionsQueue.enqueue(savedTx);

        // Update Trie
        indexItem(saved);
        // One threshold per product: this supply's threshold applies to every row of the product.
        refreshProductStock(saved, saved.getLowStockThreshold());

        return saved;
    }

    /** Adds more of an existing supply (same product, supplier and expiry) to its row. */
    private InventoryItem addToSupply(Long rowId, int quantity, Integer threshold) {
        InventoryItem item = getItemForUpdate(rowId);
        migrateLegacyStock(item);
        int previous = item.getQuantity();
        int updated;
        try { updated = Math.addExact(previous, quantity); }
        catch (ArithmeticException e) { throw new IllegalArgumentException("Stock quantity exceeds supported range"); }
        validateMaximum(item, updated);
        addStockLot(item, quantity, item.getExpirationDate());
        item.setQuantity(updated);
        updateEarliestExpiration(item);
        InventoryItem saved = itemRepository.save(item);
        StockTransaction tx = new StockTransaction(saved.getId(), saved.getSku(), saved.getName(), null, null,
                TransactionType.ADD_STOCK, quantity, previous, updated, "INVENTORY_RECEIPT",
                "Added to the same supply from " + saved.getSupplier()
                        + (saved.getExpirationDate() == null ? "" : " expiring " + saved.getExpirationDate()));
        recentTransactionsQueue.enqueue(transactionRepository.save(tx));
        indexItem(saved);
        refreshProductStock(saved, threshold);
        return saved;
    }

    @Transactional(readOnly = true)
    public List<InventoryItem> getAllItems(ItemCategory category, ItemStatus status, String search, String sort, String dir,
                                          String groupOrder) {
        List<InventoryItem> items;
        if (search != null && !search.isBlank()) {
            items = itemRepository.searchItems(search.trim());
        } else if (category != null && status != null) {
            items = itemRepository.findByCategory(category).stream()
                    .filter(i -> !i.isDeleted())
                    .filter(i -> i.getStatus() == status)
                    .toList();
        } else if (category != null) {
            items = itemRepository.findByCategory(category).stream().filter(i -> !i.isDeleted()).toList();
        } else if (status != null) {
            items = itemRepository.findByStatus(status).stream().filter(i -> !i.isDeleted()).toList();
        } else {
            items = itemRepository.findAllByDeletedFalse();
        }

        // Items within each status group are sorted on their own; the groups never mix.
        Comparator<InventoryItem> withinGroup = switch (sort == null ? "" : sort.trim().toLowerCase(Locale.ROOT)) {
            case "name" -> Comparator.comparing(InventoryItem::getName, String.CASE_INSENSITIVE_ORDER);
            case "category" -> Comparator.comparing(i -> i.getCategory() != null ? i.getCategory().name() : "");
            case "quantity" -> Comparator.comparingInt(i -> i.getQuantity() != null ? i.getQuantity() : 0);
            case "status" -> Comparator.comparing(i -> i.getStatus() != null ? i.getStatus().name() : "");
            case "sku" -> Comparator.comparing(InventoryItem::getSku, String.CASE_INSENSITIVE_ORDER);
            case "newest" -> Comparator.comparingLong(InventoryItem::getId).reversed();
            // Default: closest expiration first; items without an expiration date last.
            default -> Comparator.comparing(InventoryItem::getExpirationDate, Comparator.nullsLast(Comparator.naturalOrder()));
        };
        if ("desc".equalsIgnoreCase(dir)) {
            withinGroup = withinGroup.reversed();
        }
        boolean inStockFirst = "in-first".equalsIgnoreCase(groupOrder);
        Comparator<InventoryItem> comparator = Comparator.<InventoryItem>comparingInt(i -> statusGroup(i, inStockFirst))
                .thenComparing(withinGroup)
                .thenComparing(InventoryItem::getName, String.CASE_INSENSITIVE_ORDER);
        List<InventoryItem> sorted = new ArrayList<>(items);
        sorted.sort(comparator);
        return sorted;
    }

    /**
     * Position of an item's status group in the list. Expired is always first. The rest follow
     * "out-first" (default): Out of Stock, Low Stock, In Stock; or "in-first": In Stock, Low Stock,
     * Out of Stock. Low Stock includes Restock Needed.
     */
    private static int statusGroup(InventoryItem item, boolean inStockFirst) {
        ItemStatus status = item.getStatus();
        if (status == ItemStatus.EXPIRED) return 0;
        if (status == ItemStatus.LOW_STOCK || status == ItemStatus.RESTOCK_NEEDED) return 2;
        if (status == ItemStatus.OUT_OF_STOCK) return inStockFirst ? 3 : 1;
        if (status == ItemStatus.AVAILABLE) return inStockFirst ? 1 : 3;
        return 4; // archived, not listed normally
    }

    @Transactional(readOnly = true)
    public List<InventoryItem> searchWithTrie(String prefix) {
        // The trie finds the matching ids; the rows are read fresh, since the trie's copies go stale
        // when another row of the product changes their status.
        List<Long> ids = searchTrie.searchPrefix(prefix).stream().map(InventoryItem::getId).toList();
        java.util.Map<Long, InventoryItem> fresh = new java.util.HashMap<>();
        for (InventoryItem item : itemRepository.findAllById(ids)) fresh.put(item.getId(), item);
        return ids.stream().map(fresh::get).filter(item -> item != null && !item.isDeleted()).toList();
    }

    @Transactional(readOnly = true)
    public InventoryItem getItemById(Long id) {
        return itemRepository.findByIdAndDeletedFalse(id)
                .orElseThrow(() -> new IllegalArgumentException("Inventory item not found with ID: " + id));
    }

    public InventoryItem updateItem(Long id, ItemUpdateRequest request) {
        checkItemText(request.getName() == null || request.getName().isBlank() ? "x" : request.getName(), request.getSupplier() == null || request.getSupplier().isBlank() ? "x" : request.getSupplier(), null, request.getLowStockThreshold());
        InventoryItem item = getItemForUpdate(id);
        ItemCategory previousCategory = item.getCategory();
        java.util.Map<String, String> before = describe(item);
        // Rows of this product before the edit: if the edit makes it another product, they are refreshed too.
        List<Long> previousProductRows = productRows(item).stream().map(InventoryItem::getId).toList();

        if (request.getName() != null && !request.getName().isBlank()) {
            item.setName(NameFormatter.toUniformTitleCase(request.getName()));
        }
        if (request.getCategory() != null) {
            item.setCategory(normalizeLegacyCategory(request.getCategory(), request.getName(), request.getSubcategory(),
                    request.getProductType(), request.getProductVariant()));
        }
        if (request.getUnit() != null && !request.getUnit().isBlank()) {
            String newUnit = CategorySchema.normalizeUnit(request.getUnit());
            // Stock is counted in the base unit, so changing it would silently change what the count means.
            if (!newUnit.equals(CategorySchema.normalizeUnit(item.getUnit())) && item.getQuantity() != null && item.getQuantity() > 0) {
                throw new IllegalArgumentException("The unit cannot change while the item has stock (" + item.getQuantity()
                        + " " + item.getUnit() + "). Register the new packaging as a new item instead");
            }
            item.setUnit(newUnit);
        }
        ItemCategory effectiveCategory = item.getCategory();
        if (request.getSupplier() == null || request.getSupplier().isBlank()) {
            throw new IllegalArgumentException("Supplier is required");
        }
        if (request.getLowStockThreshold() != null) {
            if (request.getLowStockThreshold() < 0) {
                throw new IllegalArgumentException("Low stock threshold cannot be negative");
            }
            item.setLowStockThreshold(request.getLowStockThreshold());
        }
        // A row is one supply with one expiry date; its batches (split only by bundle returns) share it.
        boolean categoryChanged = previousCategory != item.getCategory();
        LocalDate newExpiry;
        if (effectiveCategory.requiresExpiration()) {
            if (request.getExpirationDate() == null) {
                throw new IllegalArgumentException("Expiration date is required for Food, Beverages and Medicine items");
            }
            newExpiry = request.getExpirationDate();
        } else if (categoryChanged) {
            newExpiry = null; // moved out of an expiring category: its dates no longer apply
        } else {
            newExpiry = request.getExpirationDate() != null ? request.getExpirationDate() : item.getExpirationDate();
        }
        if (!java.util.Objects.equals(newExpiry, item.getExpirationDate())) {
            for (StockLot lot : stockLotRepository.findByItemId(item.getId())) {
                lot.setExpirationDate(newExpiry);
                stockLotRepository.save(lot);
            }
            item.setExpirationDate(newExpiry);
        }
        item.setSupplier(request.getSupplier().trim());
        if (request.getMaximumStock() != null) item.setMaximumStock(request.getMaximumStock());
        // Fields left out of the request keep their current value.
        applySpec(item,
                nonBlank(request.getSubcategory(), item.getSubcategory()),
                nonBlank(request.getProductType(), item.getProductType()),
                nonBlank(request.getProductVariant(), item.getProductVariant()),
                nonBlank(request.getBrand(), item.getBrand()),
                request.getPackageSize() != null ? request.getPackageSize() : item.getPackageSize(),
                nonBlank(request.getPackageSizeUnit(), item.getPackageSizeUnit()),
                // "none" switches the supply to per piece: drop the container and its count.
                perPiece(request.getContainerType()) ? null : nonBlank(request.getContainerType(), item.getContainerType()),
                perPiece(request.getContainerType()) ? null
                        : request.getUnitsPerContainer() != null ? request.getUnitsPerContainer() : item.getUnitsPerContainer(),
                request.getPiecesPerUnit() != null ? request.getPiecesPerUnit() : item.getPiecesPerUnit(),
                nonBlank(request.getSize(), item.getItemSize()),
                request.getWidthMeters() != null ? request.getWidthMeters() : item.getWidthMeters(),
                request.getLengthMeters() != null ? request.getLengthMeters() : item.getLengthMeters());
        // Items created before the category schema must be completed on their first edit.
        ItemSpecValidator.normalize(item);
        ItemSpecValidator.validate(item);
        validateStockFields(item.getQuantity(), item.getMaximumStock(), item.getPackageSize(), item.getPackageSizeUnit());
        // Rows of one product may differ in supplier or expiry, but an edit may not make an exact copy.
        itemRepository.findByDeletedFalseAndCategoryAndNameIgnoreCase(item.getCategory(), item.getName()).stream()
                .filter(other -> !other.getId().equals(item.getId()))
                .filter(other -> sameSupply(other, item))
                .findFirst()
                .ifPresent(other -> {
                    throw new IllegalArgumentException("Same product with the same supplier and expiration date already exists: "
                            + other.getName() + " (SKU " + other.getSku() + ")");
                });
        rememberOptions(item);

        updateEarliestExpiration(item);
        item.recalculateStatus();
        InventoryItem saved = itemRepository.save(item);

        // Log only real changes, listing each one, e.g. "Supplier: DSWD -> Red Cross".
        java.util.Map<String, String> after = describe(saved);
        List<String> changes = new ArrayList<>();
        for (String field : after.keySet()) {
            String old = before.get(field), now = after.get(field);
            if (!java.util.Objects.equals(old, now)) {
                changes.add(field + ": " + (old == null ? "(none)" : old) + " -> " + (now == null ? "(none)" : now));
            }
        }
        if (!changes.isEmpty()) {
            StockTransaction tx = new StockTransaction(saved.getId(), saved.getSku(), saved.getName(), null, null,
                    TransactionType.UPDATE_DETAILS, 0, saved.getQuantity(), saved.getQuantity(), "INVENTORY_ADMIN",
                    "Updated " + String.join("; ", changes));
            recentTransactionsQueue.enqueue(transactionRepository.save(tx));
        }

        indexItem(saved);
        refreshProductStock(saved, request.getLowStockThreshold());
        previousProductRows.stream().filter(rowId -> !rowId.equals(saved.getId())).findFirst()
                .flatMap(itemRepository::findById).ifPresent(this::refreshProductOf);
        // Values the edit replaced (e.g. a typo) disappear from the dropdowns once nothing uses them.
        itemRepository.flush();
        pruneUnusedOptions(saved.getCategory());
        if (previousCategory != saved.getCategory()) pruneUnusedOptions(previousCategory);

        return saved;
    }

    public InventoryItem adjustStock(Long id, StockAdjustmentRequest request) {
        FieldRules.freeText("Reason", request.getRemarks(), false, 500);
        InventoryItem item = getItemForUpdate(id);
        int adjustment = request.getAdjustmentQuantity() != null ? request.getAdjustmentQuantity() : 0;
        if (adjustment == 0) throw new IllegalArgumentException("Stock adjustment must be nonzero");
        adjustment = toBaseUnits(item, adjustment, request.getQuantityUnit());
        migrateLegacyStock(item);
        int prevQty = item.getQuantity();
        int newQty;
        try { newQty = Math.addExact(prevQty, adjustment); }
        catch (ArithmeticException e) { throw new IllegalArgumentException("Stock quantity exceeds supported range"); }

        if (newQty < 0) {
            throw new IllegalArgumentException("Stock cannot be negative. Current stock: " + prevQty + ", adjustment: " + adjustment);
        }

        validateMaximum(item, newQty);

        if (adjustment > 0) {
            // Correction to this supply: same supplier and expiry. A new supply is a new row (Add Item).
            addStockLot(item, adjustment, item.getExpirationDate());
            updateEarliestExpiration(item);
        } else {
            removeStock(item, -adjustment);
        }

        item.setQuantity(newQty);
        InventoryItem saved = itemRepository.save(item);

        TransactionType type = request.getTransactionType() != null ? request.getTransactionType() :
                (adjustment > 0 ? TransactionType.ADD_STOCK : TransactionType.MANUAL_ADJUSTMENT);

        StockTransaction tx = new StockTransaction(
                saved.getId(),
                saved.getSku(),
                saved.getName(),
                null,
                null,
                type,
                adjustment,
                prevQty,
                newQty,
                request.getSourceSubsystem(),
                request.getRemarks()
        );
        StockTransaction savedTx = transactionRepository.save(tx);
        recentTransactionsQueue.enqueue(savedTx);
        indexItem(saved);
        refreshProductStock(saved, null);

        // Manage Sponsors follows this change (sponsor quantities go up or down with it).
        events.publishEvent(new InventoryStockEvents.Adjusted(saved.getId(), adjustment));
        return saved;
    }

    public void deleteItem(Long id) {
        InventoryItem item = getItemById(id);
        archivedItemRecordRepository.save(new ArchivedItemRecord(item));
        int prevQty = item.getQuantity();

        StockTransaction tx = new StockTransaction(
                item.getId(),
                item.getSku(),
                item.getName(),
                null,
                null,
                // Logged as stock leaving active inventory; the row keeps its stock, and Recover brings it back.
                TransactionType.REMOVE_STOCK,
                -prevQty,
                prevQty,
                0,
                "INVENTORY_ARCHIVE",
                "Archived: " + prevQty + " " + item.getUnit() + " moved out of active inventory"
        );
        StockTransaction savedTx = transactionRepository.save(tx);
        recentTransactionsQueue.enqueue(savedTx);

        item.archive();
        itemRepository.save(item);
        searchTrie.removeById(item.getId());
        refreshProductOf(item); // the product total no longer counts the archived row
        itemRepository.flush();
        pruneUnusedOptions(item.getCategory());
        events.publishEvent(new InventoryStockEvents.Deleted(id));
    }

    /**
     * DSA Integration: Uses Min-Heap (ExpirationPriorityQueue) to retrieve
     * items closest to expiring (FEFO) within a designated cutoff window.
     */
    @Transactional(readOnly = true)
    public List<InventoryItem> getExpiringSoonUsingHeap(int days) {
        LocalDate cutoff = LocalDate.now().plusDays(days);
        List<InventoryItem> items = itemRepository.findExpiringSoon(cutoff).stream().filter(i -> !i.isDeleted()).toList();

        ExpirationPriorityQueue heap = new ExpirationPriorityQueue(items);
        return heap.toSortedList();
    }

    /**
     * Returns stock to an item as a new lot (e.g. components released when a bundle is edited or deleted).
     * The original lots' expirations are unknown, so the returned lot conservatively takes the item's
     * current earliest expiration date.
     */
    public InventoryItem returnStock(Long itemId, int quantity, TransactionType type, String source,
                                     String remarks, Long bundleId, String bundleName) {
        return returnStock(itemId, quantity, null, type, source, remarks, bundleId, bundleName);
    }

    /** Same, with the returned batch's expiration date known (null = item's earliest expiration). */
    public InventoryItem returnStock(Long itemId, int quantity, LocalDate lotExpiration, TransactionType type, String source,
                                     String remarks, Long bundleId, String bundleName) {
        if (quantity <= 0) throw new IllegalArgumentException("Quantity to return must be greater than zero");
        // Archived items keep their stock, so components can still be returned to them.
        InventoryItem item = itemRepository.findById(itemId)
                .orElseThrow(() -> new IllegalArgumentException("Inventory item not found with ID: " + itemId));
        migrateLegacyStock(item);
        int previous = item.getQuantity();
        int updated;
        try { updated = Math.addExact(previous, quantity); }
        catch (ArithmeticException e) { throw new IllegalArgumentException("Stock quantity exceeds supported range"); }
        addStockLot(item, quantity, lotExpiration != null ? lotExpiration : item.getExpirationDate());
        item.setQuantity(updated);
        updateEarliestExpiration(item);
        InventoryItem saved = itemRepository.save(item);
        StockTransaction tx = new StockTransaction(saved.getId(), saved.getSku(), saved.getName(), bundleId,
                bundleName, type, quantity, previous, updated, source, remarks);
        StockTransaction savedTx = transactionRepository.save(tx);
        recentTransactionsQueue.enqueue(savedTx);
        if (!saved.isDeleted()) indexItem(saved);
        refreshProductStock(saved, null);
        return saved;
    }

    /** Units taken from one item (brand) and one expiration date when deducting from a product pool. */
    public record PoolDraw(Long itemId, LocalDate expirationDate, int quantity) { }

    /** Active items in the same product pool as the given item (see ProductPool), brands included. */
    @Transactional(readOnly = true)
    public List<InventoryItem> getPoolItems(InventoryItem member) {
        String key = ProductPool.keyOf(member);
        if (key.startsWith("item:")) {
            return member.isDeleted() ? List.of() : List.of(member);
        }
        return itemRepository.findByCategory(member.getCategory()).stream()
                .filter(item -> !item.isDeleted())
                .filter(item -> key.equals(ProductPool.keyOf(item)))
                .sorted(Comparator.comparing(InventoryItem::getId))
                .toList();
    }

    /**
     * Active items in the same bundle pool as the given item (ProductPool.bundleKeyOf): its product pool,
     * except rice, where every rice item (any product, variant, brand or sack size) is one pool by weight.
     */
    @Transactional(readOnly = true)
    public List<InventoryItem> getBundlePoolItems(InventoryItem member) {
        String key = ProductPool.bundleKeyOf(member);
        if (key.startsWith("item:")) {
            return member.isDeleted() ? List.of() : List.of(member);
        }
        return itemRepository.findByCategory(member.getCategory()).stream()
                .filter(item -> !item.isDeleted())
                .filter(item -> key.equals(ProductPool.bundleKeyOf(item)))
                .sorted(Comparator.comparing(InventoryItem::getId))
                .toList();
    }

    /** Unexpired stock of one item in bundle units: kg for rice (sacks × kg per sack), else its own units. */
    public static int bundleUsableStockOf(InventoryItem item) {
        return usableStockOf(item) * ProductPool.bundleUnitsPer(item);
    }

    /** Unexpired stock across every brand in the item's bundle pool, in bundle units (kg for rice). */
    @Transactional(readOnly = true)
    public int getPoolUsableStock(InventoryItem member) {
        return getBundlePoolItems(member).stream().mapToInt(InventoryService::bundleUsableStockOf).sum();
    }

    /** Unexpired stock of one item from its loaded lots (falls back to quantity for items without lots). */
    public static int usableStockOf(InventoryItem item) {
        if (item.getStockLots() == null || item.getStockLots().isEmpty()) {
            boolean expired = item.getExpirationDate() != null && !item.getExpirationDate().isAfter(LocalDate.now());
            return expired || item.getQuantity() == null ? 0 : item.getQuantity();
        }
        return item.getStockLots().stream()
                .filter(lot -> lot.getQuantity() != null && lot.getQuantity() > 0)
                .filter(lot -> lot.getExpirationDate() == null || lot.getExpirationDate().isAfter(LocalDate.now()))
                .mapToInt(StockLot::getQuantity).sum();
    }

    /**
     * Deducts from a product pool first-expiry-first-out across all its brands: every unexpired lot of
     * every item in the pool is taken in expiration order, whatever its brand. Each item that gave
     * stock gets its own transaction, so the log shows which brand was used.
     *
     * @return what was taken from which item and expiry, so it can be returned exactly
     */
    public List<PoolDraw> deductFromPool(InventoryItem member, int quantity, TransactionType type, String source,
                                         String remarks, Long bundleId, String bundleName) {
        if (quantity <= 0) throw new IllegalArgumentException("Quantity to deduct must be greater than zero");
        // Lock in id order so two assemblies touching the same pool cannot deadlock.
        List<InventoryItem> items = new ArrayList<>();
        for (InventoryItem poolItem : getBundlePoolItems(member)) {
            InventoryItem locked = getItemForUpdate(poolItem.getId());
            migrateLegacyStock(locked);
            items.add(locked);
        }
        if (ProductPool.isRicePool(member)) {
            return deductRiceByWeight(ProductPool.bundleLabelOf(member), items, quantity, type, source, remarks, bundleId, bundleName);
        }
        LocalDate today = LocalDate.now();
        List<StockLot> lots = new ArrayList<>();
        for (InventoryItem item : items) {
            stockLotRepository.findByItemId(item.getId()).stream()
                    .filter(lot -> lot.getQuantity() != null && lot.getQuantity() > 0)
                    .filter(lot -> lot.getExpirationDate() == null || lot.getExpirationDate().isAfter(today))
                    .forEach(lots::add);
        }
        int available = lots.stream().mapToInt(StockLot::getQuantity).sum();
        if (available < quantity) {
            throw new IllegalStateException("Insufficient stock for '" + ProductPool.labelOf(member) + "'. Required: "
                    + quantity + ", Available unexpired (all brands): " + available);
        }
        lots.sort(Comparator.comparing(StockLot::getExpirationDate, Comparator.nullsLast(Comparator.naturalOrder()))
                .thenComparing(StockLot::getReceivedAt, Comparator.nullsLast(Comparator.naturalOrder()))
                .thenComparing(StockLot::getId, Comparator.nullsLast(Comparator.naturalOrder())));

        List<PoolDraw> draws = new ArrayList<>();
        java.util.Map<Long, Integer> takenPerItem = new java.util.LinkedHashMap<>();
        int remaining = quantity;
        for (StockLot lot : lots) {
            if (remaining == 0) break;
            int used = Math.min(lot.getQuantity(), remaining);
            lot.setQuantity(lot.getQuantity() - used);
            stockLotRepository.save(lot);
            remaining -= used;
            Long itemId = lot.getItem().getId();
            takenPerItem.merge(itemId, used, Integer::sum);
            draws.add(new PoolDraw(itemId, lot.getExpirationDate(), used));
        }

        for (InventoryItem item : items) {
            Integer taken = takenPerItem.get(item.getId());
            if (taken == null) continue;
            int previous = item.getQuantity();
            item.setQuantity(previous - taken);
            updateEarliestExpiration(item);
            InventoryItem saved = itemRepository.save(item);
            StockTransaction tx = new StockTransaction(saved.getId(), saved.getSku(), saved.getName(), bundleId,
                    bundleName, type, -taken, previous, saved.getQuantity(), source, remarks);
            recentTransactionsQueue.enqueue(transactionRepository.save(tx));
            indexItem(saved);
            refreshProductStock(saved, null);
        }
        return draws;
    }

    /**
     * Rice by weight, closest expiry first across every item of one rice pool (same product and variant).
     * Whole sacks are used while they fit; when what is left is less than the next sack, that sack is
     * opened: it moves to a loose-kg row of the same rice (same brand, supplier and expiry) and the rest
     * is taken from there. Draws are in each item's own units (sacks, or kg for loose rice), so they can be returned exactly.
     */
    private List<PoolDraw> deductRiceByWeight(String poolLabel, List<InventoryItem> items, int kgNeeded, TransactionType type,
                                              String source, String remarks, Long bundleId, String bundleName) {
        LocalDate today = LocalDate.now();
        java.util.Map<Long, InventoryItem> byId = new java.util.LinkedHashMap<>();
        List<StockLot> lots = new ArrayList<>();
        for (InventoryItem item : items) {
            byId.put(item.getId(), item);
            stockLotRepository.findByItemId(item.getId()).stream()
                    .filter(lot -> lot.getQuantity() != null && lot.getQuantity() > 0)
                    .filter(lot -> lot.getExpirationDate() == null || lot.getExpirationDate().isAfter(today))
                    .forEach(lots::add);
        }
        long availableKg = lots.stream()
                .mapToLong(lot -> (long) lot.getQuantity() * ProductPool.bundleUnitsPer(byId.get(lot.getItem().getId())))
                .sum();
        if (availableKg < kgNeeded) {
            throw new IllegalStateException("Insufficient stock for '" + poolLabel
                    + "'. Required: " + kgNeeded + " kg, Available unexpired (all brands and sack sizes): " + availableKg + " kg");
        }
        lots.sort(Comparator.comparing(StockLot::getExpirationDate, Comparator.nullsLast(Comparator.naturalOrder()))
                .thenComparing(StockLot::getReceivedAt, Comparator.nullsLast(Comparator.naturalOrder()))
                .thenComparing(StockLot::getId, Comparator.nullsLast(Comparator.naturalOrder())));

        List<PoolDraw> draws = new ArrayList<>();
        int remaining = kgNeeded;
        for (StockLot lot : lots) {
            if (remaining == 0) break;
            InventoryItem item = byId.get(lot.getItem().getId());
            int kgPerUnit = ProductPool.bundleUnitsPer(item);
            int whole = Math.min(lot.getQuantity(), remaining / kgPerUnit);
            if (whole > 0) {
                lot.setQuantity(lot.getQuantity() - whole);
                stockLotRepository.save(lot);
                changeStock(item, -whole, type, source, remarks, bundleId, bundleName);
                draws.add(new PoolDraw(item.getId(), lot.getExpirationDate(), whole));
                remaining -= whole * kgPerUnit;
            }
            // Less than one unit is still needed and this lot has units left: open one.
            if (remaining > 0 && lot.getQuantity() > 0) {
                lot.setQuantity(lot.getQuantity() - 1);
                stockLotRepository.save(lot);
                changeStock(item, -1, TransactionType.REMOVE_STOCK, "RICE_REPACK",
                        "Opened 1 " + item.getUnit() + " (" + kgPerUnit + " kg) to fill " + bundleName
                                + "; moved to loose rice by kg", bundleId, bundleName);
                StockLot looseLot = addLooseRice(item, kgPerUnit, lot.getExpirationDate(), "RICE_REPACK",
                        "Loose rice from 1 opened " + item.getUnit() + " (" + kgPerUnit + " kg) of " + item.getDisplayName(),
                        bundleId, bundleName);
                InventoryItem loose = looseLot.getItem();
                looseLot.setQuantity(looseLot.getQuantity() - remaining);
                stockLotRepository.save(looseLot);
                changeStock(loose, -remaining, type, source, remarks, bundleId, bundleName);
                draws.add(new PoolDraw(loose.getId(), looseLot.getExpirationDate(), remaining));
                remaining = 0;
            }
        }
        return draws;
    }

    /**
     * Puts the kg of an opened rice sack on the loose-kg row of the same rice (same name, product, variant,
     * brand, supplier and expiry), creating that row the first time. Returns the new stock lot.
     */
    private StockLot addLooseRice(InventoryItem sack, int kg, LocalDate expiry, String source, String remarks,
                                  Long bundleId, String bundleName) {
        InventoryItem spec = new InventoryItem();
        spec.setName(sack.getName());
        spec.setCategory(sack.getCategory());
        spec.setUnit("kg");
        spec.setSubcategory(sack.getSubcategory());
        spec.setProductType(sack.getProductType());
        spec.setProductVariant(sack.getProductVariant());
        spec.setBrand(sack.getBrand());
        spec.setSupplier(sack.getSupplier());
        // Loose rice is a leftover, not a product to restock, so it raises no low stock alert.
        spec.setLowStockThreshold(0);
        spec.setExpirationDate(expiry);
        ItemSpecValidator.normalize(spec);

        // Reuse the loose row of this supply, also one archived when it was emptied (brought back quietly).
        InventoryItem row = itemRepository.findByCategory(spec.getCategory()).stream()
                .filter(other -> sameText(other.getName(), spec.getName()) && sameSupply(other, spec))
                .min(Comparator.comparing(InventoryItem::isDeleted).thenComparing(InventoryItem::getId))
                .map(other -> getItemForUpdate(other.getId()))
                .orElse(null);
        if (row != null && row.isDeleted()) restoreQuietly(row);
        if (row == null) {
            ItemSpecValidator.validate(spec);
            spec.setSku(generateSku(spec.getCategory(), nonBlank(spec.getProductType(), nonBlank(spec.getSubcategory(), spec.getName()))));
            spec.setQuantity(0);
            spec.recalculateStatus();
            row = itemRepository.save(spec);
        } else {
            migrateLegacyStock(row);
        }
        StockLot lot = new StockLot(generateLotCode(), row, kg, expiry);
        row.addStockLot(lot);
        stockLotRepository.save(lot);
        changeStock(row, kg, TransactionType.ADD_STOCK, source, remarks, bundleId, bundleName);
        return lot;
    }

    /**
     * Returns kg of rice from a bundle as loose kg: part of a sack the bundle took whole goes back by weight
     * to the loose-kg row of that rice and expiry. Returns the loose row's id.
     */
    public Long returnLooseRice(Long sackItemId, int kg, LocalDate expiry, String source, String remarks,
                                Long bundleId, String bundleName) {
        if (kg <= 0) throw new IllegalArgumentException("Quantity to return must be greater than zero");
        InventoryItem sack = itemRepository.findById(sackItemId)
                .orElseThrow(() -> new IllegalArgumentException("Inventory item not found with ID: " + sackItemId));
        LocalDate lotExpiry = expiry != null ? expiry : sack.getExpirationDate();
        return addLooseRice(sack, kg, lotExpiry, source, remarks, bundleId, bundleName).getItem().getId();
    }

    /** True for a loose-kg rice row (kg left from sacks opened for bundles). */
    public static boolean isLooseRice(InventoryItem item) {
        return item != null && "kg".equals(CategorySchema.normalizeUnit(item.getUnit()))
                && Integer.valueOf(1).equals(ProductPool.kgPerUnit(item));
    }

    /**
     * Puts whole sacks back from a loose-kg rice row: when it holds at least one sack's worth, that much
     * goes back to the sack row of the same rice (same name, product, variant, brand, supplier and expiry),
     * largest sack first. Used after a bundle returns rice, so an opened sack that comes back whole is a
     * sack again instead of loose kg.
     */
    public void resealLooseRice(Long looseItemId, Long bundleId, String bundleName) {
        InventoryItem loose = getItemForUpdate(looseItemId);
        if (!isLooseRice(loose)) return;
        migrateLegacyStock(loose);
        LocalDate expiry = loose.getExpirationDate();
        List<InventoryItem> sacks = itemRepository.findByDeletedFalseAndCategoryAndNameIgnoreCase(loose.getCategory(), loose.getName())
                .stream()
                .filter(other -> "sack".equals(CategorySchema.normalizeUnit(other.getUnit())))
                .filter(other -> ProductPool.kgPerUnit(other) != null)
                .filter(other -> sameText(other.getProductType(), loose.getProductType())
                        && sameText(other.getProductVariant(), loose.getProductVariant())
                        && sameText(other.getBrand(), loose.getBrand())
                        && sameText(other.getSupplier(), loose.getSupplier())
                        && java.util.Objects.equals(other.getExpirationDate(), expiry))
                .sorted(Comparator.comparing(ProductPool::kgPerUnit).reversed())
                .toList();
        if (sacks.isEmpty()) {
            tidyLooseRow(loose);
            return;
        }

        List<StockLot> lots = stockLotRepository.findByItemId(loose.getId()).stream()
                .filter(lot -> lot.getQuantity() != null && lot.getQuantity() > 0)
                .filter(lot -> java.util.Objects.equals(lot.getExpirationDate(), expiry))
                .sorted(Comparator.comparing(StockLot::getId))
                .toList();
        int availableKg = lots.stream().mapToInt(StockLot::getQuantity).sum();
        for (InventoryItem candidate : sacks) {
            int kgPerSack = ProductPool.kgPerUnit(candidate);
            int count = availableKg / kgPerSack;
            if (count == 0) continue;
            int kg = count * kgPerSack;
            int toTake = kg;
            for (StockLot lot : lots) {
                if (toTake == 0) break;
                int used = Math.min(lot.getQuantity(), toTake);
                lot.setQuantity(lot.getQuantity() - used);
                stockLotRepository.save(lot);
                toTake -= used;
            }
            availableKg -= kg;
            String remarks = "Re-sealed " + count + " × " + kgPerSack + " kg sack(s) from returned loose rice";
            changeStock(loose, -kg, TransactionType.REMOVE_STOCK, "RICE_REPACK", remarks, bundleId, bundleName);
            InventoryItem sack = getItemForUpdate(candidate.getId());
            migrateLegacyStock(sack);
            addStockLot(sack, count, expiry);
            changeStock(sack, count, TransactionType.ADD_STOCK, "RICE_REPACK", remarks, bundleId, bundleName);
        }
        tidyLooseRow(loose);
    }

    /**
     * Keeps the item list free of empty loose rice rows: an emptied row is archived, and an archived one that
     * got rice back is quietly brought back to active inventory.
     */
    private void tidyLooseRow(InventoryItem loose) {
        int quantity = loose.getQuantity() == null ? 0 : loose.getQuantity();
        if (quantity == 0 && !loose.isDeleted()) {
            deleteItem(loose.getId());
        } else if (quantity > 0 && loose.isDeleted()) {
            restoreQuietly(loose);
        }
    }

    /** Archives loose rice rows that are already empty (e.g. emptied before empty rows were archived). */
    public void archiveEmptyLooseRice() {
        itemRepository.findAllByDeletedFalse().stream()
                .filter(InventoryService::isLooseRice)
                .filter(item -> item.getQuantity() == null || item.getQuantity() == 0)
                .map(InventoryItem::getId)
                .toList()
                .forEach(this::deleteItem);
    }

    /** Brings an archived row back to active inventory without logging a recovery (used for loose rice rows). */
    private void restoreQuietly(InventoryItem item) {
        archivedItemRecordRepository.findAllByOriginalItemIdAndRestoredAtIsNull(item.getId())
                .forEach(record -> { record.markRestored(); archivedItemRecordRepository.save(record); });
        item.restore();
        InventoryItem saved = itemRepository.save(item);
        indexItem(saved);
        refreshProductStock(saved, null);
    }

    /** Changes an item's quantity by delta (its lots already updated) and logs it in the Stock Log. */
    private void changeStock(InventoryItem item, int delta, TransactionType type, String source, String remarks,
                             Long bundleId, String bundleName) {
        int previous = item.getQuantity() == null ? 0 : item.getQuantity();
        item.setQuantity(previous + delta);
        updateEarliestExpiration(item);
        InventoryItem saved = itemRepository.save(item);
        StockTransaction tx = new StockTransaction(saved.getId(), saved.getSku(), saved.getName(), bundleId,
                bundleName, type, delta, previous, saved.getQuantity(), source, remarks);
        recentTransactionsQueue.enqueue(transactionRepository.save(tx));
        indexItem(saved);
        refreshProductStock(saved, null);
    }

    /** One pool for the bundle item picker. itemId is the pool's representative: send it as the bundle line's itemId. */
    public record BundlePoolView(Long itemId, String label, ItemCategory category, String unit,
                                 int usableStock, int totalStock, List<PoolBrandView> brands) { }

    public record PoolBrandView(Long itemId, String name, String brand, String supplier, String sku, int quantity,
                                int usableStock, LocalDate expirationDate) { }

    /**
     * Product pools for the Add Bundle item picker, one entry per product with all its brands.
     * The search uses the item search trie (name, SKU, type, product, variant and brand prefixes);
     * a pool is listed when any of its brands matches.
     */
    @Transactional(readOnly = true)
    public List<BundlePoolView> getBundlePools(String search) {
        List<InventoryItem> active = itemRepository.findAllByDeletedFalse();
        java.util.Map<String, List<InventoryItem>> pools = new java.util.LinkedHashMap<>();
        for (InventoryItem item : active) {
            pools.computeIfAbsent(ProductPool.bundleKeyOf(item), key -> new ArrayList<>()).add(item);
        }
        final java.util.Set<Long> matches = search == null || search.isBlank() ? null : new java.util.HashSet<>();
        if (matches != null) {
            for (InventoryItem hit : searchTrie.searchPrefix(search)) matches.add(hit.getId());
        }
        List<BundlePoolView> views = new ArrayList<>();
        for (List<InventoryItem> members : pools.values()) {
            if (matches != null && members.stream().noneMatch(item -> matches.contains(item.getId()))) continue;
            members.sort(Comparator.comparing(InventoryItem::getId));
            InventoryItem representative = members.get(0);
            List<PoolBrandView> brands = members.stream().map(item -> new PoolBrandView(item.getId(), item.getDisplayName(),
                    item.getBrand(), item.getSupplier(), item.getSku(), item.getQuantity() == null ? 0 : item.getQuantity(),
                    usableStockOf(item), item.getExpirationDate())).toList();
            // Pool totals are in bundle units (kg for rice); each brand row keeps its own unit.
            views.add(new BundlePoolView(representative.getId(), ProductPool.bundleLabelOf(representative),
                    representative.getCategory(), ProductPool.bundleUnitOf(representative),
                    members.stream().mapToInt(InventoryService::bundleUsableStockOf).sum(),
                    members.stream().mapToInt(item -> (item.getQuantity() == null ? 0 : item.getQuantity())
                            * ProductPool.bundleUnitsPer(item)).sum(), brands));
        }
        views.sort(Comparator.comparing(BundlePoolView::label, String.CASE_INSENSITIVE_ORDER));
        return views;
    }

    public List<InventoryItem> getArchivedItems() { return itemRepository.findAllByDeletedTrue(); }
    public List<ArchivedItemRecord> getArchivedItemHistory() { return archivedItemRecordRepository.findAll(); }

    public InventoryItem restoreItem(Long id) {
        InventoryItem item = itemRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Inventory item not found with ID: " + id));
        if (!item.isDeleted()) throw new IllegalStateException("Inventory item is already active");
        archivedItemRecordRepository.findAllByOriginalItemIdAndRestoredAtIsNull(id).stream()
                .max(Comparator.comparing(ArchivedItemRecord::getArchivedAt))
                .ifPresent(record -> { record.markRestored(); archivedItemRecordRepository.save(record); });
        item.restore();
        InventoryItem saved = itemRepository.save(item);
        int restoredQty = saved.getQuantity() == null ? 0 : saved.getQuantity();
        StockTransaction tx = new StockTransaction(saved.getId(), saved.getSku(), saved.getName(), null, null,
                TransactionType.ADD_STOCK, restoredQty, 0, restoredQty, "INVENTORY_ARCHIVE",
                "Recovered from archive: " + restoredQty + " " + saved.getUnit() + " back in active inventory");
        recentTransactionsQueue.enqueue(transactionRepository.save(tx));
        rememberOptions(saved);
        indexItem(saved);
        refreshProductStock(saved, null);
        return saved;
    }

    public List<CategoryOption> getCategoryOptions() {
        seedCategoryOptions();
        return categoryOptionRepository.findAllByOrderByCategoryAscDepthAscParentValueAscValueAsc();
    }

    private InventoryItem getItemForUpdate(Long id) {
        return itemRepository.findForUpdateById(id)
                .orElseThrow(() -> new IllegalArgumentException("Inventory item not found with ID: " + id));
    }

    @Transactional(readOnly = true)
    public DashboardSummaryResponse getDashboardSummary() {
        DashboardSummaryResponse res = new DashboardSummaryResponse();
        // Counts are per product (all supplies, and brands where bundles pool them), not per row.
        java.util.Map<String, List<InventoryItem>> products = new java.util.LinkedHashMap<>();
        for (InventoryItem item : itemRepository.findAllByDeletedFalse()) {
            products.computeIfAbsent(ProductPool.keyOf(item), key -> new ArrayList<>()).add(item);
        }
        long available = 0, low = 0, restock = 0, out = 0, expired = 0;
        for (List<InventoryItem> rows : products.values()) {
            int total = rows.stream().mapToInt(InventoryItem::getUsableQuantity).sum();
            switch (InventoryItem.productStatus(total, rows.get(0).getLowStockThreshold())) {
                case AVAILABLE -> available++;
                case LOW_STOCK -> low++;
                case RESTOCK_NEEDED -> restock++;
                default -> out++;
            }
            // A product counts as having expired stock when any of its supplies has expired.
            if (rows.stream().anyMatch(row -> row.getStatus() == ItemStatus.EXPIRED)) expired++;
        }
        res.setTotalItems(products.size());
        res.setTotalStockQuantity(itemRepository.sumTotalStockQuantity());
        res.setAvailableCount(available);
        res.setLowStockCount(low);
        res.setRestockNeededCount(restock);
        res.setOutOfStockCount(out);
        res.setExpiredCount(expired);

        LocalDate cutoff30Days = LocalDate.now().plusDays(30);
        res.setExpiringSoonCount(itemRepository.findExpiringSoon(cutoff30Days).size());

        long readyBundles = 0;
        for (Bundle bundle : bundleRepository.findAll()) {
            readyBundles += bundle.getAssembledCount();
        }
        res.setReadyBundlesCount(readyBundles);

        return res;
    }

    @Transactional(readOnly = true)
    public List<RestockUrgencyHeap.RestockAlert> getRestockQueue() {
        // One row per product: its productUsableStock is the whole product's unexpired total.
        java.util.Map<String, InventoryItem> perProduct = new java.util.LinkedHashMap<>();
        for (InventoryItem item : itemRepository.findAllByDeletedFalse()) {
            perProduct.putIfAbsent(ProductPool.keyOf(item), item);
        }
        return RestockUrgencyHeap.getRestockQueue(new ArrayList<>(perProduct.values()));
    }

    public void enqueueTransaction(StockTransaction tx) {
        if (tx != null) {
            recentTransactionsQueue.enqueue(tx);
        }
    }

    @Transactional(readOnly = true)
    public List<StockTransaction> getRecentTransactions() {
        return recentTransactionsQueue.getRecentTransactions();
    }

    @Transactional(readOnly = true)
    public List<StockTransaction> getAllTransactions() {
        return transactionRepository.findAllByOrderByTimestampDesc();
    }

    @Transactional(readOnly = true)
    public byte[] exportToExcel() {
        List<InventoryItem> items = itemRepository.findAll();
        items.sort(Comparator.comparingLong(InventoryItem::getId).reversed());
        return ExcelExportUtil.exportInventoryToXlsx(items);
    }

    @Transactional(readOnly = true)
    public String exportToCsv() {
        List<InventoryItem> items = itemRepository.findAllByDeletedFalse();
        StringBuilder sb = new StringBuilder();
        sb.append(String.join(",", com.barangay.drrm.util.InventoryExportColumns.ALL.stream()
                .map(column -> escapeCsv(column.header())).toList())).append("\n");

        for (InventoryItem item : items) {
            sb.append(String.join(",", com.barangay.drrm.util.InventoryExportColumns.ALL.stream()
                    .map(column -> {
                        Object value = column.value().apply(item);
                        return value == null ? "" : escapeCsv(value instanceof java.math.BigDecimal number
                                ? number.stripTrailingZeros().toPlainString() : value.toString());
                    }).toList())).append("\n");
        }

        return sb.toString();
    }

    private void validateStockFields(Integer quantity, Integer maximum, java.math.BigDecimal packageSize, String packageUnit) {
        if (quantity != null && quantity < 0) throw new IllegalArgumentException("Stock quantity cannot be negative");
        if (maximum != null && maximum <= 0) throw new IllegalArgumentException("Maximum stock must be greater than zero");
        if (maximum != null && quantity != null && quantity > maximum) throw new IllegalArgumentException("Initial stock exceeds the configured maximum of " + maximum);
        if (packageSize != null && packageSize.signum() <= 0) throw new IllegalArgumentException("Package size must be greater than zero");
        if ((packageSize == null) != (packageUnit == null || packageUnit.isBlank())) throw new IllegalArgumentException("Package size and package size unit must be provided together");
    }

    private void validateMaximum(InventoryItem item, int proposed) {
        if (item.getMaximumStock() != null && proposed > item.getMaximumStock()) {
            throw new IllegalStateException("Stock limit exceeded for '" + item.getName() + "'. Current: " + item.getQuantity() + ", proposed: " + proposed + ", maximum: " + item.getMaximumStock());
        }
    }

    private String nonBlank(String value, String fallback) { return value == null || value.isBlank() ? fallback : value.trim(); }

    /** Equipment subcategories (EQUIPMENT depth 1) that replaced the old separate categories. */
    private static final String MEDICAL_EQUIPMENT = "Medical Equipment";
    private static final String RESCUE_GEAR = "Rescue Gear";
    private static final String TOOLS = "Tools";
    private static final String EMERGENCY_EQUIPMENT = "Emergency Equipment";

    /** Where a legacy category goes: an active category and, for EQUIPMENT, its subcategory. */
    private record LegacyTarget(ItemCategory category, String equipmentSubcategory) { }

    /**
     * Maps a legacy category to an active one, guessing from the product details where the legacy
     * value covered several categories. Active categories are returned unchanged.
     */
    @SuppressWarnings("deprecation")
    private static LegacyTarget legacyTarget(ItemCategory category, String... productDetails) {
        if (category == null || !category.isLegacy()) return new LegacyTarget(category, null);
        String details = String.join(" ", java.util.Arrays.stream(productDetails)
                .map(value -> value == null ? "" : value).toList()).toLowerCase(Locale.ROOT);
        return switch (category) {
            case FOOD_AND_WATER -> new LegacyTarget(containsAny(details, "water", "beverage", "drink", "juice", "soda",
                    "coffee", "tea", "milk") ? ItemCategory.BEVERAGES : ItemCategory.FOOD, null);
            case MEDICAL -> containsAny(details, "medicine", "tablet", "capsule", "syrup", "drug", "vitamin",
                    "ointment", "paracetamol", "amoxicillin", "antibiotic")
                    ? new LegacyTarget(ItemCategory.MEDICINE, null)
                    : new LegacyTarget(ItemCategory.EQUIPMENT, MEDICAL_EQUIPMENT);
            case MEDICAL_EQUIPMENT -> new LegacyTarget(ItemCategory.EQUIPMENT, MEDICAL_EQUIPMENT);
            case RESCUE_GEAR -> new LegacyTarget(ItemCategory.EQUIPMENT, RESCUE_GEAR);
            case TOOLS -> new LegacyTarget(ItemCategory.EQUIPMENT, TOOLS);
            case EMERGENCY_EQUIPMENT -> new LegacyTarget(ItemCategory.EQUIPMENT, EMERGENCY_EQUIPMENT);
            default -> // OTHERS
                    containsAny(details, "medical equipment") ? new LegacyTarget(ItemCategory.EQUIPMENT, MEDICAL_EQUIPMENT)
                    : containsAny(details, "cloth", "shirt", "pants", "jacket") ? new LegacyTarget(ItemCategory.CLOTHING, null)
                    : containsAny(details, "shelter", "tent", "tarp", "blanket", "mat") ? new LegacyTarget(ItemCategory.SHELTER_MATERIALS, null)
                    : containsAny(details, "hygiene", "soap", "toothpaste", "toothbrush", "shampoo", "napkin", "diaper")
                            ? new LegacyTarget(ItemCategory.HYGIENE_SUPPLIES, null)
                    : containsAny(details, "tool", "hammer", "shovel", "saw") ? new LegacyTarget(ItemCategory.EQUIPMENT, TOOLS)
                    : new LegacyTarget(ItemCategory.EQUIPMENT, EMERGENCY_EQUIPMENT);
        };
    }

    /** Active category for a request that may still send a legacy value. */
    private ItemCategory normalizeLegacyCategory(ItemCategory category, String... productDetails) {
        return legacyTarget(category, productDetails).category();
    }

    private static boolean containsAny(String text, String... needles) {
        for (String needle : needles) if (text.contains(needle)) return true;
        return false;
    }

    private String generateSku(ItemCategory category, String productType) {
        long sequence = skuSequenceRepository.saveAndFlush(new SkuSequence()).getId();
        String prefix = productType.trim().toUpperCase(Locale.ROOT).replaceAll("[^A-Z0-9 ]", "").trim();
        String[] words = prefix.split("\\s+");
        if (words.length > 1) {
            StringBuilder initials = new StringBuilder();
            for (String word : words) if (!word.isEmpty()) initials.append(word.charAt(0));
            prefix = initials.toString();
        } else if (prefix.length() > 3) {
            prefix = prefix.substring(0, 3);
        }
        if (prefix.isBlank()) prefix = category.name().replace("_", "").substring(0, Math.min(3, category.name().replace("_", "").length()));
        return prefix + "-" + Year.now() + "-" + String.format(Locale.ROOT, "%06d", sequence);
    }

    private String generateLotCode() {
        long sequence = skuSequenceRepository.saveAndFlush(new SkuSequence()).getId();
        return "LOT-" + Year.now() + "-" + String.format(Locale.ROOT, "%06d", sequence);
    }

    private void addStockLot(InventoryItem item, int quantity, LocalDate expirationDate) {
        StockLot lot = new StockLot(generateLotCode(), item, quantity, expirationDate);
        item.addStockLot(lot);
        stockLotRepository.save(lot);
    }

    /**
     * Takes stock out for an adjustment (damage, loss, disposal, miscount). Unlike bundle deductions,
     * expired batches go first, so expired goods can be written off; then first-expiry-first-out.
     */
    private void removeStock(InventoryItem item, int quantity) {
        List<StockLot> lots = new ArrayList<>(stockLotRepository.findByItemId(item.getId()));
        LocalDate today = LocalDate.now();
        lots.sort(Comparator.<StockLot>comparingInt(lot -> lot.getExpirationDate() != null && !lot.getExpirationDate().isAfter(today) ? 0 : 1)
                .thenComparing(StockLot::getExpirationDate, Comparator.nullsLast(Comparator.naturalOrder()))
                .thenComparing(StockLot::getReceivedAt, Comparator.nullsLast(Comparator.naturalOrder()))
                .thenComparing(StockLot::getId, Comparator.nullsLast(Comparator.naturalOrder())));
        int remaining = quantity;
        for (StockLot lot : lots) {
            if (remaining == 0) break;
            int available = lot.getQuantity() == null ? 0 : lot.getQuantity();
            if (available <= 0) continue;
            int used = Math.min(available, remaining);
            lot.setQuantity(available - used);
            stockLotRepository.save(lot);
            remaining -= used;
        }
        if (remaining > 0) throw new IllegalStateException("Insufficient stock for '" + item.getName() + "'");
        updateEarliestExpiration(item);
    }

    private void updateEarliestExpiration(InventoryItem item) {
        List<StockLot> inStock = stockLotRepository.findByItemId(item.getId()).stream()
                .filter(lot -> lot.getQuantity() != null && lot.getQuantity() > 0).toList();
        if (inStock.isEmpty() || inStock.stream().anyMatch(lot -> lot.getExpirationDate() == null)) {
            item.setExpirationDate(null);
            return;
        }
        LocalDate today = LocalDate.now();
        LocalDate nearestFuture = inStock.stream().map(StockLot::getExpirationDate)
                .filter(date -> date.isAfter(today)).min(LocalDate::compareTo).orElse(null);
        LocalDate effective = nearestFuture != null ? nearestFuture
                : inStock.stream().map(StockLot::getExpirationDate).max(LocalDate::compareTo).orElse(null);
        item.setExpirationDate(effective);
    }

    private void migrateLegacyStock(InventoryItem item) {
        if (stockLotRepository.findByItemId(item.getId()).isEmpty() && item.getQuantity() != null && item.getQuantity() > 0) {
            addStockLot(item, item.getQuantity(), item.getExpirationDate());
        }
        updateEarliestExpiration(item);
    }

    /** Item fields an edit can change, by display label, for the edit log. */
    private static java.util.Map<String, String> describe(InventoryItem item) {
        java.util.Map<String, String> fields = new java.util.LinkedHashMap<>();
        fields.put("Name", item.getName());
        fields.put("Category", item.getCategory() == null ? null : item.getCategory().getDisplayName());
        fields.put("Type / Subcategory", item.getSubcategory());
        fields.put("Product", item.getProductType());
        fields.put("Variant", item.getProductVariant());
        fields.put("Brand", item.getBrand());
        fields.put("Unit", item.getUnit());
        fields.put("Container", item.getContainerType());
        fields.put("Units per container", str(item.getUnitsPerContainer()));
        fields.put("Content per unit", item.getPackageSize() == null ? null
                : item.getPackageSize().stripTrailingZeros().toPlainString() + " " + item.getPackageSizeUnit());
        fields.put("Pieces per unit", str(item.getPiecesPerUnit()));
        fields.put("Size", item.getItemSize());
        fields.put("Width (m)", item.getWidthMeters() == null ? null : item.getWidthMeters().stripTrailingZeros().toPlainString());
        fields.put("Length (m)", item.getLengthMeters() == null ? null : item.getLengthMeters().stripTrailingZeros().toPlainString());
        fields.put("Low stock threshold", str(item.getLowStockThreshold()));
        fields.put("Maximum stock", str(item.getMaximumStock()));
        fields.put("Expiration date", str(item.getExpirationDate()));
        fields.put("Supplier", item.getSupplier());
        return fields;
    }

    private static String str(Object value) { return value == null ? null : value.toString(); }

    /** Copies the classification and packaging fields onto the item (trimmed; blank becomes null). */
    private void applySpec(InventoryItem item, String subcategory, String productType, String variant, String brand,
                           java.math.BigDecimal packageSize, String packageSizeUnit, String containerType,
                           Integer unitsPerContainer, Integer piecesPerUnit, String size,
                           java.math.BigDecimal widthMeters, java.math.BigDecimal lengthMeters) {
        item.setSubcategory(nonBlank(subcategory, null));
        item.setProductType(nonBlank(productType, null));
        item.setProductVariant(nonBlank(variant, null));
        item.setBrand(nonBlank(brand, null));
        item.setPackageSize(packageSize);
        item.setPackageSizeUnit(nonBlank(packageSizeUnit, null));
        item.setContainerType(perPiece(containerType) ? null : nonBlank(containerType, null));
        item.setUnitsPerContainer(perPiece(containerType) ? null : unitsPerContainer);
        item.setPiecesPerUnit(piecesPerUnit);
        item.setItemSize(nonBlank(size, null));
        item.setWidthMeters(widthMeters);
        item.setLengthMeters(lengthMeters);
    }

    /** Container "none": the supply was given per piece, with no box or case. */
    private static boolean perPiece(String containerType) {
        return containerType != null && containerType.trim().equalsIgnoreCase("none");
    }

    /** Converts a quantity entered in containers (e.g. 50 boxes) to base units (e.g. 2,500 bottles). */
    private static int toBaseUnits(InventoryItem item, int quantity, QuantityUnit unit) {
        if (unit != QuantityUnit.CONTAINER) return quantity;
        Integer perContainer = item.getUnitsPerContainer();
        if (perContainer == null || perContainer <= 0) {
            throw new IllegalArgumentException("'" + item.getName() + "' has no container; enter the quantity in " + item.getUnit());
        }
        try { return Math.multiplyExact(quantity, perContainer); }
        catch (ArithmeticException e) { throw new IllegalArgumentException("Stock quantity exceeds supported range"); }
    }

    /**
     * Active rows of the item's product: its ProductPool (all supplies, and for Food, Beverages,
     * Medicine and Hygiene all brands). This is the product for bundles and for low stock.
     */
    private List<InventoryItem> productRows(InventoryItem member) {
        return getPoolItems(member);
    }

    /**
     * True when two rows are the same supply of the same catalogue product: same name,
     * classification, brand and packaging. Supplier and expiry are compared separately by callers.
     */
    private static boolean sameProduct(InventoryItem item, InventoryItem spec) {
        return sameText(item.getName(), spec.getName())
                && item.getCategory() == spec.getCategory()
                && sameText(item.getSubcategory(), spec.getSubcategory())
                && sameText(item.getProductType(), spec.getProductType())
                && sameText(item.getProductVariant(), spec.getProductVariant())
                && sameText(item.getBrand(), spec.getBrand())
                && sameText(CategorySchema.normalizeUnit(item.getUnit()), CategorySchema.normalizeUnit(spec.getUnit()))
                && sameText(item.getContainerType(), spec.getContainerType())
                && java.util.Objects.equals(item.getUnitsPerContainer(), spec.getUnitsPerContainer())
                && sameNumber(item.getPackageSize(), spec.getPackageSize())
                && sameText(item.getPackageSizeUnit(), spec.getPackageSizeUnit())
                && java.util.Objects.equals(item.getPiecesPerUnit(), spec.getPiecesPerUnit())
                && sameText(item.getItemSize(), spec.getItemSize())
                && sameNumber(item.getWidthMeters(), spec.getWidthMeters())
                && sameNumber(item.getLengthMeters(), spec.getLengthMeters());
    }

    /** Same product, same supplier and same expiry: the same supply. */
    private static boolean sameSupply(InventoryItem item, InventoryItem spec) {
        return sameProduct(item, spec) && sameText(item.getSupplier(), spec.getSupplier())
                && java.util.Objects.equals(item.getExpirationDate(), spec.getExpirationDate());
    }

    /**
     * Recomputes the product's unexpired total across all its rows and each row's status from it,
     * so Low Stock reflects the whole product, not one supply. The given row (locked by the caller)
     * is updated in memory; the other rows get a column-only update, so a concurrent stock change
     * to them is never overwritten.
     *
     * @param threshold when not null, becomes the low stock threshold of every row of the product
     *                  (one threshold per product; the latest one entered wins)
     */
    private void refreshProductStock(InventoryItem member, Integer threshold) {
        if (member == null || member.getCategory() == null) return;
        refreshRows(productRows(member), threshold, member);
    }

    /** Refreshes a product from any of its rows, without changing that row in memory. */
    private void refreshProductOf(InventoryItem anyRow) {
        if (anyRow == null || anyRow.getCategory() == null) return;
        refreshRows(productRows(anyRow), null, null);
    }

    private void refreshRows(List<InventoryItem> rows, Integer threshold, InventoryItem lockedMember) {
        int total = rows.stream().mapToInt(InventoryItem::getUsableQuantity).sum();
        for (InventoryItem row : rows) {
            Integer rowThreshold = threshold != null ? threshold : row.getLowStockThreshold();
            if (lockedMember != null && row.getId().equals(lockedMember.getId())) {
                lockedMember.setProductUsableStock(total);
                lockedMember.setLowStockThreshold(rowThreshold);
                lockedMember.recalculateStatus();
                continue;
            }
            ItemStatus status = row.statusWith(total, rowThreshold);
            if (!java.util.Objects.equals(row.getProductUsableStock(), total)
                    || !java.util.Objects.equals(row.getLowStockThreshold(), rowThreshold) || row.getStatus() != status) {
                itemRepository.updateProductColumns(row.getId(), total, rowThreshold, status);
            }
        }
    }

    /**
     * Recomputes every product's total and status. Runs at startup and daily just after midnight,
     * so rows whose expiry date has passed turn Expired and stop counting toward their product.
     */
    @org.springframework.scheduling.annotation.Scheduled(cron = "0 5 0 * * *")
    public void refreshAllProducts() {
        java.util.Set<String> done = new java.util.HashSet<>();
        for (InventoryItem item : itemRepository.findAllByDeletedFalse()) {
            if (done.add(ProductPool.keyOf(item))) refreshProductOf(item);
        }
    }

    private static boolean sameText(String a, String b) {
        return (a == null ? "" : a.trim()).equalsIgnoreCase(b == null ? "" : b.trim());
    }

    private static boolean sameNumber(java.math.BigDecimal a, java.math.BigDecimal b) {
        return a == null ? b == null : b != null && a.compareTo(b) == 0;
    }

    public void refreshSearchTrie(InventoryItem item) {
        if (item != null) {
            indexItem(item);
        }
    }

    private void indexItem(InventoryItem item) {
        searchTrie.removeById(item.getId());
        searchTrie.insert(item.getName(), item);
        searchTrie.insert(item.getSku(), item);
        searchTrie.insert(item.getSubcategory(), item);
        searchTrie.insert(item.getProductType(), item);
        searchTrie.insert(item.getProductVariant(), item);
        searchTrie.insert(item.getBrand(), item);
        searchTrie.insert(item.getSupplier(), item);
    }

    /**
     * Hibernate created CHECK constraints listing the enum values that existed when the tables were
     * made, and ddl-auto=update never refreshes them: new categories would fail on insert. A failure
     * here (e.g. missing ALTER privilege) is logged, not fatal.
     */
    private void dropStaleEnumChecks() {
        List<Runnable> drops = List.of(itemRepository::dropItemCategoryCheck, itemRepository::dropItemStatusCheck,
                itemRepository::dropCategoryOptionCategoryCheck, itemRepository::dropArchivedItemCategoryCheck);
        for (Runnable drop : drops) {
            try { drop.run(); }
            catch (RuntimeException e) {
                org.slf4j.LoggerFactory.getLogger(InventoryService.class)
                        .warn("Could not drop a stale enum CHECK constraint: {}", e.getMessage());
            }
        }
    }

    private void rememberOption(ItemCategory category, int depth, String parent, String value) {
        if (value == null || value.isBlank()) return;
        String parentValue = parent == null ? "" : parent.trim();
        String clean = value.trim();
        if (!categoryOptionRepository.existsByCategoryAndDepthAndParentValueIgnoreCaseAndValueIgnoreCase(category, depth, parentValue, clean)) {
            categoryOptionRepository.save(new CategoryOption(category, depth, parentValue, clean));
        }
    }

    /**
     * Saves the item's classification values as dropdown options, so a value typed through "Others"
     * is offered next time. Each value is filed under its parent level's value (see CategorySchema).
     */
    private void rememberOptions(InventoryItem item) {
        for (CategoryOption option : optionsOf(item)) {
            rememberOption(option.getCategory(), option.getDepth(), option.getParentValue(), option.getValue());
        }
    }

    /** The dropdown options an item's classification values occupy (unsaved). */
    private static List<CategoryOption> optionsOf(InventoryItem item) {
        List<CategoryOption> result = new ArrayList<>();
        CategorySchema.of(item.getCategory()).ifPresent(schema -> {
            for (CategorySchema.Level level : schema.levels()) {
                String value = level.field().read(item);
                if (value == null || value.isBlank()) continue;
                String parent = "";
                if (level.parentDepth() > 0) {
                    parent = schema.levels().stream().filter(l -> l.depth() == level.parentDepth()).findFirst()
                            .map(l -> l.field().read(item)).orElse(null);
                    if (parent == null || parent.isBlank()) continue;
                }
                result.add(new CategoryOption(item.getCategory(), level.depth(), parent.trim(), value.trim()));
            }
        });
        return result;
    }

    /**
     * Deletes dropdown values of a category that were typed through "Others" and that no active item
     * uses anymore, e.g. a typo the admin corrected by editing the item. Preset values always stay.
     * Archived items do not keep a value; restoring the item adds its values back.
     */
    private void pruneUnusedOptions(ItemCategory category) {
        if (category == null) return;
        java.util.Set<String> keep = new java.util.HashSet<>();
        for (CatalogPresets.Preset preset : CatalogPresets.all()) {
            keep.add(optionKey(preset.category(), preset.depth(), preset.parent(), preset.value()));
        }
        for (InventoryItem item : itemRepository.findByCategory(category)) {
            if (item.isDeleted()) continue;
            for (CategoryOption used : optionsOf(item)) {
                keep.add(optionKey(used.getCategory(), used.getDepth(), used.getParentValue(), used.getValue()));
            }
        }
        List<CategoryOption> unused = categoryOptionRepository.findAllByCategory(category).stream()
                .filter(option -> !keep.contains(optionKey(option.getCategory(), option.getDepth(),
                        option.getParentValue(), option.getValue())))
                .toList();
        if (!unused.isEmpty()) categoryOptionRepository.deleteAll(unused);
    }

    /** Adds the preset dropdown values that are not stored yet (one read, then only the missing rows). */
    private void seedCategoryOptions() {
        java.util.Set<String> stored = new java.util.HashSet<>();
        for (CategoryOption option : categoryOptionRepository.findAll()) {
            stored.add(optionKey(option.getCategory(), option.getDepth(), option.getParentValue(), option.getValue()));
        }
        List<CategoryOption> missing = new ArrayList<>();
        for (CatalogPresets.Preset preset : CatalogPresets.all()) {
            if (stored.add(optionKey(preset.category(), preset.depth(), preset.parent(), preset.value()))) {
                missing.add(new CategoryOption(preset.category(), preset.depth(), preset.parent(), preset.value()));
            }
        }
        if (!missing.isEmpty()) categoryOptionRepository.saveAll(missing);
    }

    private static String optionKey(ItemCategory category, Integer depth, String parent, String value) {
        return category + "|" + depth + "|" + (parent == null ? "" : parent.trim().toLowerCase(Locale.ROOT))
                + "|" + (value == null ? "" : value.trim().toLowerCase(Locale.ROOT));
    }

    /**
     * Moves items and dropdown options off the legacy categories onto active ones. The old Medical
     * Equipment, Rescue Gear, Tools and Emergency Equipment categories become subcategories of
     * EQUIPMENT; an item's old subcategory moves down to EQUIPMENT's "Item type" level.
     * Packaging fields are not guessed: legacy items must be completed on their next edit.
     */
    @SuppressWarnings("deprecation")
    private void migrateLegacyCategories() {
        for (ItemCategory legacy : ItemCategory.values()) {
            if (!legacy.isLegacy()) continue;
            for (InventoryItem item : itemRepository.findByCategory(legacy)) {
                LegacyTarget target = legacyTarget(legacy, item.getName(), item.getSubcategory(),
                        item.getProductType(), item.getProductVariant());
                item.setCategory(target.category());
                if (target.equipmentSubcategory() != null && !target.equipmentSubcategory().equalsIgnoreCase(item.getSubcategory())) {
                    item.setProductType(nonBlank(item.getSubcategory(), item.getProductType()));
                    item.setSubcategory(target.equipmentSubcategory());
                }
                itemRepository.save(item);
            }

            for (CategoryOption option : categoryOptionRepository.findAllByCategory(legacy)) {
                LegacyTarget target = legacyTarget(legacy, option.getParentValue(), option.getValue());
                String subcategory = target.equipmentSubcategory();
                int depth = option.getDepth();
                String parent = option.getParentValue();
                if (subcategory != null) {
                    // Old depth 1 values become EQUIPMENT "Item type" options under their subcategory.
                    if (depth != 1) { categoryOptionRepository.delete(option); continue; }
                    depth = 2;
                    parent = subcategory;
                }
                // Old OTHERS seeds were the category names themselves (e.g. "Clothing"); they are not needed now.
                boolean isCategoryName = option.getValue().equalsIgnoreCase(target.category().getDisplayName())
                        || option.getValue().equalsIgnoreCase(subcategory);
                boolean duplicate = categoryOptionRepository.existsByCategoryAndDepthAndParentValueIgnoreCaseAndValueIgnoreCase(
                        target.category(), depth, parent, option.getValue());
                if (isCategoryName || duplicate) {
                    categoryOptionRepository.delete(option);
                } else {
                    option.setCategory(target.category());
                    option.setDepth(depth);
                    option.setParentValue(parent);
                    categoryOptionRepository.save(option);
                }
            }
        }
        // EQUIPMENT was once a legacy alias of Emergency Equipment; such rows have no subcategory yet.
        for (InventoryItem item : itemRepository.findByCategory(ItemCategory.EQUIPMENT)) {
            if (item.getSubcategory() == null || item.getSubcategory().isBlank()) {
                item.setSubcategory(EMERGENCY_EQUIPMENT);
                itemRepository.save(item);
            }
        }
    }

    private String escapeCsv(String value) {
        if (value == null) return "";
        if (value.contains(",") || value.contains("\"") || value.contains("\n")) {
            return "\"" + value.replace("\"", "\"\"") + "\"";
        }
        return value;
    }
}
