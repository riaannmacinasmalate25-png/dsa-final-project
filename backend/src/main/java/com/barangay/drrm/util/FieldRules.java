package com.barangay.drrm.util;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.regex.Pattern;

/**
 * What each kind of text box may hold, checked on the server so a direct request cannot get past the form
 * (the browser applies the same rules, see frontend lib/fieldRules.ts). Each method returns the cleaned value
 * (control characters and angle brackets removed, spaces collapsed and trimmed) or throws a 400 with a message
 * in plain words that the form shows. A blank optional value comes back as null.
 */
public final class FieldRules {

    private static final Pattern CONTROL_OR_MARKUP = Pattern.compile("[\\u0000-\\u001f\\u007f<>]");
    private static final Pattern MULTI_SPACE = Pattern.compile(" {2,}");
    private static final Pattern PERSON_NAME = Pattern.compile("^[\\p{L}\\p{M}][\\p{L}\\p{M} .'’-]*$");
    private static final Pattern THING_NAME = Pattern.compile("^[\\p{L}\\p{M}\\p{N}][\\p{L}\\p{M}\\p{N} .,'’&()/+#%:-]*$");
    private static final Pattern ADDRESS = Pattern.compile("^[\\p{L}\\p{M}\\p{N}][\\p{L}\\p{M}\\p{N} .,'’&()/#:;-]*$");
    private static final Pattern CODE = Pattern.compile("^[A-Z0-9-]+$");

    private FieldRules() {
    }

    /** Removes control characters and markup brackets, collapses spaces, trims. Never null. */
    public static String tidy(String value) {
        if (value == null) {
            return "";
        }
        String cleaned = CONTROL_OR_MARKUP.matcher(value).replaceAll("");
        return MULTI_SPACE.matcher(cleaned).replaceAll(" ").trim();
    }

    /** A person's first, middle or last name. */
    public static String personName(String label, String value, boolean required, int max) {
        String text = base(label, value, required, max, 0);
        if (text != null && !PERSON_NAME.matcher(text).matches()) {
            throw bad(label + " can only have letters, spaces, hyphens, apostrophes and periods.");
        }
        return text;
    }

    /** The name of an item, bundle, sponsor, center, hotline or supplier. */
    public static String thingName(String label, String value, boolean required, int max) {
        String text = base(label, value, required, max, 0);
        if (text != null && !THING_NAME.matcher(text).matches()) {
            throw bad(label + " has a character that is not allowed. Use letters, numbers and common punctuation.");
        }
        return text;
    }

    /** A code or SKU: upper case letters, digits and hyphens. */
    public static String code(String label, String value, boolean required, int max) {
        String text = base(label, value, required, max, 0);
        if (text != null && !CODE.matcher(text.toUpperCase()).matches()) {
            throw bad(label + " can only have letters, numbers and hyphens.");
        }
        return text == null ? null : text.toUpperCase();
    }

    /** An address or location line. */
    public static String address(String label, String value, boolean required, int max) {
        String text = base(label, value, required, max, 3);
        if (text != null && !ADDRESS.matcher(text).matches()) {
            throw bad(label + " has a character that is not allowed.");
        }
        return text;
    }

    /** Free text: descriptions, notes, reasons and messages. Line breaks are kept. */
    public static String freeText(String label, String value, boolean required, int max) {
        String text = value == null ? "" : value.replaceAll("[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f<>]", "").trim();
        return finish(label, text, required, max, 0);
    }

    /** A whole number in a range, e.g. a quantity. */
    public static int wholeNumber(String label, Integer value, int min, int max) {
        if (value == null) {
            throw bad("Enter " + label.toLowerCase() + ".");
        }
        if (value < min) {
            throw bad(min == 0 ? label + " cannot be negative." : label + " must be at least " + min + ".");
        }
        if (value > max) {
            throw bad(label + " must be at most " + max + ".");
        }
        return value;
    }

    /** A decimal number in a range, e.g. a width in metres. */
    public static double decimal(String label, Double value, double min, double max) {
        if (value == null || value.isNaN() || value.isInfinite()) {
            throw bad("Enter " + label.toLowerCase() + ".");
        }
        if (value < min) {
            throw bad(min == 0 ? label + " cannot be negative." : label + " must be at least " + min + ".");
        }
        if (value > max) {
            throw bad(label + " must be at most " + max + ".");
        }
        return value;
    }

    private static String base(String label, String value, boolean required, int max, int min) {
        return finish(label, tidy(value), required, max, min);
    }

    private static String finish(String label, String text, boolean required, int max, int min) {
        if (text.isEmpty()) {
            if (required) {
                throw bad("Enter " + label.toLowerCase() + ".");
            }
            return null;
        }
        if (min > 0 && text.length() < min) {
            throw bad(label + " needs at least " + min + " characters.");
        }
        if (max > 0 && text.length() > max) {
            throw bad(label + " can be at most " + max + " characters.");
        }
        return text;
    }

    private static ResponseStatusException bad(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
