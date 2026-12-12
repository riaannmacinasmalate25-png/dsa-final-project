package com.barangay.drrm.catalog;

import com.barangay.drrm.model.InventoryItem;
import com.barangay.drrm.model.ItemCategory;

import java.util.EnumMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;

/**
 * What the Add/Edit item form asks for each category: the classification levels (dropdowns) and,
 * depending on the chosen base unit, the packaging fields. Every listed field is required.
 *
 * <p>Packaging follows the GS1 hierarchy: stock is always counted in the <b>base unit</b> (the
 * smallest countable unit: can, bottle, tablet, piece). Consumables also have a <b>container</b>
 * (box/case) holding a fixed number of base units, and a net <b>content</b> per base unit
 * (weight, volume or strength). Content is stored in InventoryItem.packageSize/packageSizeUnit.
 *
 * <p>Served to the frontend by GET /api/v1/inventory/category-options.
 */
public final class CategorySchema {

    private CategorySchema() { }

    /** Item field a classification level is stored in. */
    public enum LevelField {
        SUBCATEGORY(InventoryItem::getSubcategory),
        PRODUCT_TYPE(InventoryItem::getProductType),
        VARIANT(InventoryItem::getProductVariant),
        BRAND(InventoryItem::getBrand);

        private final Function<InventoryItem, String> reader;

        LevelField(Function<InventoryItem, String> reader) { this.reader = reader; }

        public String read(InventoryItem item) { return reader.apply(item); }
    }

    /**
     * One dropdown. Its options are the CategoryOption rows with this depth whose parentValue is the
     * item's value at parentDepth (0 = no parent).
     */
    public record Level(int depth, LevelField field, String label, int parentDepth) { }

    /** Extra packaging fields a base unit can require. */
    public enum PackagingField {
        /** containerType + unitsPerContainer, e.g. "box" of 50. */
        CONTAINER,
        /** packageSize + packageSizeUnit: net weight, volume, strength or roll length per base unit. */
        CONTENT,
        /** piecesPerUnit, e.g. pieces per set, pads per pack. */
        PIECES_PER_UNIT,
        /** widthMeters + lengthMeters, e.g. a 4 x 6 m tarpaulin. */
        DIMENSIONS,
        /** itemSize, e.g. M, XL. */
        SIZE
    }

    /**
     * The fields asked when the admin picks this base unit.
     *
     * @param contentLabel  what CONTENT means for this unit, e.g. "Net weight per can"
     * @param contentUnits  allowed packageSizeUnit values when CONTENT is required
     * @param containerTypes allowed containerType values when CONTAINER is required
     */
    public record BaseUnitRule(String baseUnit, List<PackagingField> requires, String contentLabel,
                               List<String> contentUnits, List<String> containerTypes) {
        public boolean needs(PackagingField field) { return requires.contains(field); }
    }

    public record Schema(ItemCategory category, List<Level> levels, List<BaseUnitRule> baseUnits) {
        public Optional<BaseUnitRule> rule(String baseUnit) {
            String unit = normalizeUnit(baseUnit);
            return baseUnits.stream().filter(rule -> rule.baseUnit().equals(unit)).findFirst();
        }

        public Optional<Level> level(LevelField field) {
            return levels.stream().filter(level -> level.field() == field).findFirst();
        }
    }

    /** Clothing size presets; the size dropdown also accepts a typed value. */
    public static final List<String> CLOTHING_SIZES = List.of("XS", "S", "M", "L", "XL", "XXL");

    private static final List<String> WEIGHT = List.of("g", "kg");
    private static final List<String> VOLUME = List.of("ml", "L");
    private static final List<String> STRENGTH = List.of("mg", "mcg", "g");
    private static final List<String> BOX_OR_CASE = List.of("box", "case");
    // Food also arrives in sacks (e.g. packs of noodles or canned goods packed in a sack).
    private static final List<String> FOOD_CONTAINERS = List.of("box", "case", "sack");

    private static BaseUnitRule rule(String unit, List<PackagingField> requires, String contentLabel,
                                     List<String> contentUnits, List<String> containers) {
        return new BaseUnitRule(unit, requires, contentLabel, contentUnits, containers);
    }

    private static final List<PackagingField> CONTAINER_AND_CONTENT = List.of(PackagingField.CONTAINER, PackagingField.CONTENT);

    private static final Map<ItemCategory, Schema> SCHEMAS = new EnumMap<>(ItemCategory.class);

    static {
        put(ItemCategory.FOOD,
                List.of(new Level(1, LevelField.SUBCATEGORY, "Type", 0),
                        new Level(2, LevelField.PRODUCT_TYPE, "Product", 1),
                        new Level(3, LevelField.VARIANT, "Variant", 2),
                        new Level(4, LevelField.BRAND, "Brand", 2)),
                List.of(rule("can", CONTAINER_AND_CONTENT, "Net weight per can", WEIGHT, FOOD_CONTAINERS),
                        rule("pack", CONTAINER_AND_CONTENT, "Net weight per pack", WEIGHT, FOOD_CONTAINERS),
                        rule("sachet", CONTAINER_AND_CONTENT, "Net weight per sachet", WEIGHT, FOOD_CONTAINERS),
                        rule("bottle", CONTAINER_AND_CONTENT, "Volume per bottle", VOLUME, FOOD_CONTAINERS),
                        rule("piece", CONTAINER_AND_CONTENT, "Net weight per piece", WEIGHT, FOOD_CONTAINERS),
                        // A sack is its own container: no box level.
                        rule("sack", List.of(PackagingField.CONTENT), "Weight per sack", List.of("kg"), List.of()),
                        // Loose rice by weight, e.g. what is left of a sack opened to fill bundles.
                        rule("kg", List.of(), "Weight", List.of(), List.of())));

        put(ItemCategory.BEVERAGES,
                List.of(new Level(1, LevelField.SUBCATEGORY, "Type", 0),
                        new Level(2, LevelField.PRODUCT_TYPE, "Product", 1),
                        new Level(3, LevelField.BRAND, "Brand", 2)),
                List.of(rule("bottle", CONTAINER_AND_CONTENT, "Volume per bottle", VOLUME, BOX_OR_CASE),
                        rule("can", CONTAINER_AND_CONTENT, "Volume per can", VOLUME, BOX_OR_CASE),
                        rule("pouch", CONTAINER_AND_CONTENT, "Volume per pouch", VOLUME, BOX_OR_CASE),
                        rule("gallon", CONTAINER_AND_CONTENT, "Volume per gallon", VOLUME, BOX_OR_CASE),
                        rule("sachet", CONTAINER_AND_CONTENT, "Weight per sachet", List.of("g"), BOX_OR_CASE)));

        put(ItemCategory.MEDICINE,
                List.of(new Level(1, LevelField.SUBCATEGORY, "Form", 0),
                        new Level(2, LevelField.PRODUCT_TYPE, "Drug name", 1),
                        new Level(3, LevelField.BRAND, "Brand", 2)),
                List.of(rule("tablet", CONTAINER_AND_CONTENT, "Strength per tablet", STRENGTH, List.of("box")),
                        rule("capsule", CONTAINER_AND_CONTENT, "Strength per capsule", STRENGTH, List.of("box")),
                        // Syrup / suspension: count bottles, volume per bottle.
                        rule("bottle", CONTAINER_AND_CONTENT, "Volume per bottle", List.of("ml"), List.of("box"))));

        put(ItemCategory.EQUIPMENT,
                List.of(new Level(1, LevelField.SUBCATEGORY, "Subcategory", 0),
                        new Level(2, LevelField.PRODUCT_TYPE, "Item type", 1)),
                List.of(rule("piece", List.of(), null, List.of(), List.of()),
                        rule("unit", List.of(), null, List.of(), List.of()),
                        rule("set", List.of(PackagingField.PIECES_PER_UNIT), null, List.of(), List.of())));

        put(ItemCategory.SHELTER_MATERIALS,
                List.of(new Level(1, LevelField.SUBCATEGORY, "Type", 0)),
                List.of(rule("piece", List.of(PackagingField.DIMENSIONS), null, List.of(), List.of()),
                        rule("unit", List.of(PackagingField.DIMENSIONS), null, List.of(), List.of()),
                        rule("roll", List.of(PackagingField.CONTENT), "Length per roll", List.of("m"), List.of())));

        put(ItemCategory.CLOTHING,
                List.of(new Level(1, LevelField.SUBCATEGORY, "Type", 0)),
                List.of(rule("piece", List.of(PackagingField.SIZE), null, List.of(), List.of()),
                        rule("pack", List.of(PackagingField.PIECES_PER_UNIT, PackagingField.SIZE), null, List.of(), List.of())));

        put(ItemCategory.HYGIENE_SUPPLIES,
                List.of(new Level(1, LevelField.SUBCATEGORY, "Type", 0),
                        new Level(2, LevelField.BRAND, "Brand", 1)),
                List.of(rule("bar", CONTAINER_AND_CONTENT, "Weight per bar", List.of("g"), BOX_OR_CASE),
                        rule("tube", CONTAINER_AND_CONTENT, "Content per tube", List.of("g", "ml"), BOX_OR_CASE),
                        rule("bottle", CONTAINER_AND_CONTENT, "Volume per bottle", VOLUME, BOX_OR_CASE),
                        rule("pack", List.of(PackagingField.CONTAINER, PackagingField.PIECES_PER_UNIT), null, List.of(), BOX_OR_CASE),
                        rule("piece", List.of(PackagingField.CONTAINER), null, List.of(), BOX_OR_CASE)));
    }

    private static void put(ItemCategory category, List<Level> levels, List<BaseUnitRule> baseUnits) {
        SCHEMAS.put(category, new Schema(category, levels, baseUnits));
    }

    /** Schema of an active category; legacy categories have none (migrate them first). */
    public static Optional<Schema> of(ItemCategory category) {
        return Optional.ofNullable(SCHEMAS.get(category));
    }

    /** Active categories in display order. */
    public static List<Schema> all() {
        return List.copyOf(SCHEMAS.values());
    }

    /**
     * Normalizes a unit name: trims, lowercases, maps plurals and common abbreviations
     * ("pcs" -> "piece", "bottles" -> "bottle", "ML" -> "ml"). "L" stays upper case.
     */
    public static String normalizeUnit(String unit) {
        if (unit == null) return null;
        String u = unit.trim().toLowerCase(Locale.ROOT);
        if (u.isEmpty()) return u;
        return switch (u) {
            case "pc", "pcs", "pieces" -> "piece";
            case "l", "liter", "liters", "litre", "litres" -> "L";
            case "milliliter", "milliliters", "millilitre", "millilitres" -> "ml";
            case "gram", "grams" -> "g";
            case "kilogram", "kilograms", "kgs" -> "kg";
            case "meter", "meters", "metre", "metres" -> "m";
            case "boxes" -> "box";
            case "cases" -> "case";
            case "units" -> "unit";
            default -> u.endsWith("es") && (u.endsWith("ches") || u.endsWith("xes")) ? u.substring(0, u.length() - 2)
                    : u.endsWith("s") && u.length() > 3 ? u.substring(0, u.length() - 1) : u;
        };
    }
}
