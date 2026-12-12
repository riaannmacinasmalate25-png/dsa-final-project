package com.barangay.drrm.util;

import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class FieldRulesTest {

    @Test
    void tidyDropsMarkupAndExtraSpaces() {
        assertThat(FieldRules.tidy("  Rice   <b>25kg</b>\u0007 ")).isEqualTo("Rice b25kg/b");
    }

    @Test
    void personNamesTakeRealNamesAndRefuseDigits() {
        assertThat(FieldRules.personName("First name", "  Ma.  Dela Cruz-O'Brien ", true, 60)).isEqualTo("Ma. Dela Cruz-O'Brien");
        assertThat(FieldRules.personName("First name", "José Núñez", true, 60)).isEqualTo("José Núñez");
        assertThatThrownBy(() -> FieldRules.personName("First name", "R2D2", true, 60))
                .isInstanceOf(ResponseStatusException.class).hasMessageContaining("only have letters");
    }

    @Test
    void requiredAndOptionalBlanks() {
        assertThatThrownBy(() -> FieldRules.thingName("Item name", "   ", true, 120)).hasMessageContaining("Enter item name");
        assertThat(FieldRules.thingName("Supplier", "  ", false, 120)).isNull();
    }

    @Test
    void thingNamesAllowCommonPunctuationAndRefuseSymbols() {
        assertThat(FieldRules.thingName("Item name", "Milk 30 g (sachet) & Co.", true, 120)).isEqualTo("Milk 30 g (sachet) & Co.");
        assertThatThrownBy(() -> FieldRules.thingName("Item name", "Rice; DROP TABLE", true, 120)).hasMessageContaining("not allowed");
    }

    @Test
    void lengthLimitsAreEnforced() {
        assertThatThrownBy(() -> FieldRules.thingName("Item name", "x".repeat(121), true, 120)).hasMessageContaining("at most 120");
        assertThatThrownBy(() -> FieldRules.address("Address", "ab", true, 200)).hasMessageContaining("at least 3");
    }

    @Test
    void codesAreUpperCased() {
        assertThat(FieldRules.code("Bundle code", "bnd-0001", true, 40)).isEqualTo("BND-0001");
        assertThatThrownBy(() -> FieldRules.code("Bundle code", "bnd 1", true, 40)).hasMessageContaining("letters, numbers and hyphens");
    }

    @Test
    void numbersStayInRange() {
        assertThat(FieldRules.wholeNumber("Quantity", 40, 0, 1000)).isEqualTo(40);
        assertThatThrownBy(() -> FieldRules.wholeNumber("Quantity", -1, 0, 1000)).hasMessageContaining("cannot be negative");
        assertThatThrownBy(() -> FieldRules.wholeNumber("Quantity", 1001, 0, 1000)).hasMessageContaining("at most 1000");
        assertThatThrownBy(() -> FieldRules.wholeNumber("Quantity", null, 0, 1000)).hasMessageContaining("Enter quantity");
        assertThatThrownBy(() -> FieldRules.decimal("Width", Double.NaN, 0, 100)).hasMessageContaining("Enter width");
    }

    @Test
    void freeTextKeepsLineBreaksButNotMarkup() {
        assertThat(FieldRules.freeText("Notes", "Line one\nLine <two>", false, 1000)).isEqualTo("Line one\nLine two");
    }
}
