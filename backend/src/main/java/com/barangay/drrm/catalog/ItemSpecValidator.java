package com.barangay.drrm.catalog;

import com.barangay.drrm.catalog.CategorySchema.BaseUnitRule;
import com.barangay.drrm.catalog.CategorySchema.Level;
import com.barangay.drrm.catalog.CategorySchema.PackagingField;
import com.barangay.drrm.catalog.CategorySchema.Schema;
import com.barangay.drrm.model.InventoryItem;
import com.barangay.drrm.model.ItemCategory;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Checks an item against {@link CategorySchema}: every classification level, the base unit and the
 * packaging fields that base unit requires. All of them are required (expiration is checked by the
 * service, since it belongs to the received stock lot).
 */
public final class ItemSpecValidator {

    private ItemSpecValidator() { }

    /** Medicine forms whose base unit is fixed. A typed (custom) form may use any medicine base unit. */
    private static final Map<String, String> MEDICINE_FORM_UNIT = Map.of(
            "tablet", "tablet", "capsule", "capsule", "syrup", "bottle", "suspension", "bottle");

    /** Throws IllegalArgumentException listing every missing or invalid field. */
    public static void validate(InventoryItem item) {
        List<String> errors = check(item);
        if (!errors.isEmpty()) throw new IllegalArgumentException(String.join("; ", errors));
    }

    public static List<String> check(InventoryItem item) {
        List<String> errors = new ArrayList<>();
        if (isBlank(item.getName())) errors.add("Item name is required");
        if (isBlank(item.getSupplier())) errors.add("Supplier is required");
        if (item.getLowStockThreshold() == null || item.getLowStockThreshold() < 0)
            errors.add("Low stock threshold is required and cannot be negative");

        ItemCategory category = item.getCategory();
        if (category == null) {
            errors.add("Category is required");
            return errors;
        }
        Schema schema = CategorySchema.of(category).orElse(null);
        if (schema == null) {
            errors.add("Category " + category.name() + " is no longer used; pick one of: " + activeCategories());
            return errors;
        }

        for (Level level : schema.levels()) {
            if (isBlank(level.field().read(item))) errors.add(level.label() + " is required");
        }

        BaseUnitRule rule = schema.rule(item.getUnit()).orElse(null);
        if (rule == null) {
            errors.add("Unit for " + category.getDisplayName() + " must be one of: "
                    + schema.baseUnits().stream().map(BaseUnitRule::baseUnit).collect(Collectors.joining(", ")));
            return errors;
        }

        // Rice is counted per sack; kg is only for loose rice left from a sack opened for bundles.
        if (category == ItemCategory.FOOD && item.getSubcategory() != null
                && "rice".equals(item.getSubcategory().trim().toLowerCase(Locale.ROOT))
                && !List.of("sack", "kg").contains(rule.baseUnit())) {
            errors.add("Rice must be counted per sack");
        }
        // Sack as a unit is for rice only; other food packed in sacks uses sack as its container.
        if (category == ItemCategory.FOOD && "sack".equals(rule.baseUnit()) && (item.getSubcategory() == null
                || !"rice".equals(item.getSubcategory().trim().toLowerCase(Locale.ROOT)))) {
            errors.add("Sack is a unit for rice only; for other food packed in sacks, pick sack as the container");
        }

        if (category == ItemCategory.MEDICINE && item.getSubcategory() != null) {
            String expected = MEDICINE_FORM_UNIT.get(item.getSubcategory().trim().toLowerCase(Locale.ROOT));
            if (expected != null && !expected.equals(rule.baseUnit()))
                errors.add(item.getSubcategory().trim() + " must be counted per " + expected);
        }

        // No container means the supply was given per piece (loose cans, bottles...): nothing more to check.
        if (rule.needs(PackagingField.CONTAINER) && !isBlank(item.getContainerType())) {
            if (!rule.containerTypes().contains(CategorySchema.normalizeUnit(item.getContainerType())))
                errors.add("Container must be one of: " + String.join(", ", rule.containerTypes()));
            if (!isPositive(item.getUnitsPerContainer()))
                errors.add("Number of " + rule.baseUnit() + "s per " + nonBlank(item.getContainerType(), "container")
                        + " is required and must be greater than zero");
        }
        if (rule.needs(PackagingField.CONTENT)) {
            if (!isPositive(item.getPackageSize())) errors.add(rule.contentLabel() + " is required and must be greater than zero");
            if (isBlank(item.getPackageSizeUnit()) || !rule.contentUnits().contains(CategorySchema.normalizeUnit(item.getPackageSizeUnit())))
                errors.add(rule.contentLabel() + " unit must be one of: " + String.join(", ", rule.contentUnits()));
        }
        if (rule.needs(PackagingField.PIECES_PER_UNIT) && !isPositive(item.getPiecesPerUnit()))
            errors.add("Pieces per " + rule.baseUnit() + " is required and must be greater than zero");
        if (rule.needs(PackagingField.DIMENSIONS)) {
            if (!isPositive(item.getWidthMeters())) errors.add("Width (m) is required and must be greater than zero");
            if (!isPositive(item.getLengthMeters())) errors.add("Length (m) is required and must be greater than zero");
        }
        if (rule.needs(PackagingField.SIZE) && isBlank(item.getItemSize())) errors.add("Size is required");
        return errors;
    }

    /**
     * Normalizes unit spellings and clears packaging fields the base unit does not use, so a unit
     * change (e.g. pack to sack) does not leave stale container data behind.
     */
    public static void normalize(InventoryItem item) {
        item.setUnit(CategorySchema.normalizeUnit(item.getUnit()));
        if (item.getContainerType() != null) item.setContainerType(CategorySchema.normalizeUnit(item.getContainerType()));
        if (item.getPackageSizeUnit() != null) item.setPackageSizeUnit(CategorySchema.normalizeUnit(item.getPackageSizeUnit()));
        if (item.getItemSize() != null) item.setItemSize(item.getItemSize().trim().toUpperCase(Locale.ROOT));

        BaseUnitRule rule = CategorySchema.of(item.getCategory()).flatMap(schema -> schema.rule(item.getUnit())).orElse(null);
        if (rule == null) return;
        if (!rule.needs(PackagingField.CONTAINER)) { item.setContainerType(null); item.setUnitsPerContainer(null); }
        if (!rule.needs(PackagingField.CONTENT)) { item.setPackageSize(null); item.setPackageSizeUnit(null); }
        if (!rule.needs(PackagingField.PIECES_PER_UNIT)) item.setPiecesPerUnit(null);
        if (!rule.needs(PackagingField.DIMENSIONS)) { item.setWidthMeters(null); item.setLengthMeters(null); }
        if (!rule.needs(PackagingField.SIZE)) item.setItemSize(null);
        CategorySchema.of(item.getCategory()).ifPresent(schema -> {
            for (CategorySchema.LevelField field : CategorySchema.LevelField.values()) {
                if (schema.level(field).isEmpty()) clearLevel(item, field);
            }
        });
    }

    private static void clearLevel(InventoryItem item, CategorySchema.LevelField field) {
        switch (field) {
            case SUBCATEGORY -> item.setSubcategory(null);
            case PRODUCT_TYPE -> item.setProductType(null);
            case VARIANT -> item.setProductVariant(null);
            case BRAND -> item.setBrand(null);
        }
    }

    private static String activeCategories() {
        return Arrays.stream(ItemCategory.values()).filter(c -> !c.isLegacy()).map(Enum::name).collect(Collectors.joining(", "));
    }

    private static boolean isBlank(String value) { return value == null || value.isBlank(); }

    private static String nonBlank(String value, String fallback) { return isBlank(value) ? fallback : value.trim(); }

    private static boolean isPositive(Integer value) { return value != null && value > 0; }

    private static boolean isPositive(BigDecimal value) { return value != null && value.signum() > 0; }
}
