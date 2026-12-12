/**
 * One set of rules for what each kind of text box accepts. Every kind has:
 * - format: tidies what was typed (run on each keystroke, so it must be safe to run again and again), and
 * - error: the message to show under the box, or undefined when the value is fine.
 * The backend applies the same rules (FieldRules.java), so a direct request cannot get past them.
 */

export interface RuleOptions {
  required?: boolean;
  /** Longest value allowed (characters). */
  max?: number;
  /** Shortest value allowed when something is entered (characters). */
  min?: number;
}

export interface TextRule {
  format: (value: string) => string;
  error: (value: string, options?: RuleOptions) => string | undefined;
}

const CONTROL_OR_MARKUP = /[\u0000-\u001f\u007f<>]/g;

/** Removes control characters and angle brackets (no markup), and collapses runs of spaces. Safe to repeat. */
export function tidy(value: string): string {
  return value.replace(CONTROL_OR_MARKUP, '').replace(/ {2,}/g, ' ').replace(/^ /, '');
}

/** The final form of a value when the box is left: tidy, and no spaces at either end. */
export const settle = (value: string) => tidy(value).trim();

function lengthError(label: string, value: string, { required, max, min }: RuleOptions): string | undefined {
  const text = value.trim();
  if (!text) return required ? `Enter ${label.toLowerCase()}.` : undefined;
  if (min && text.length < min) return `${label} needs at least ${min} characters.`;
  if (max && text.length > max) return `${label} can be at most ${max} characters.`;
  return undefined;
}

const PERSON_NAME = /^[\p{L}\p{M}][\p{L}\p{M} .'’-]*$/u;

/** "juan dela cruz-o'brien" -> "Juan dela Cruz-O'Brien"; small joining words stay lower case after the first word. */
const SMALL_WORDS = new Set(['de', 'del', 'dela', 'delos', 'delas', 'la', 'las', 'los', 'van', 'von', 'bin', 'ibn']);
export function titleCaseName(value: string): string {
  return tidy(value)
    .split(' ')
    .map((word, index) => {
      if (!word) return word;
      const lower = word.toLowerCase();
      if (index > 0 && SMALL_WORDS.has(lower)) return lower;
      return lower.replace(/(^|[-'’.])(\p{L})/gu, (_, sep: string, letter: string) => sep + letter.toUpperCase());
    })
    .join(' ');
}

/** A person's first, middle or last name: letters, spaces, hyphens, apostrophes and periods; no digits or symbols. */
export const personName = (label = 'Name'): TextRule => ({
  format: tidy,
  error: (value, options = {}) => {
    const base = lengthError(label, value, { max: 60, ...options });
    if (base) return base;
    const text = value.trim();
    if (text && !PERSON_NAME.test(text)) return `${label} can only have letters, spaces, hyphens, apostrophes and periods.`;
    return undefined;
  },
});

/** Names of things (items, bundles, sponsors, centers, hotlines): letters, digits and common punctuation. */
const THING_NAME = /^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N} .,'’&()/+#%:-]*$/u;
export const thingName = (label = 'Name'): TextRule => ({
  format: tidy,
  error: (value, options = {}) => {
    const base = lengthError(label, value, { max: 120, ...options });
    if (base) return base;
    const text = value.trim();
    if (text && !THING_NAME.test(text)) return `${label} has a character that is not allowed. Use letters, numbers and common punctuation.`;
    return undefined;
  },
});

/** Codes and SKUs: upper case letters, digits and hyphens. */
export const codeText = (label = 'Code'): TextRule => ({
  format: (value) => value.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 40),
  error: (value, options = {}) => lengthError(label, value, { max: 40, ...options }),
});

/** An address or location line. Letters, digits and the punctuation addresses use. */
const ADDRESS = /^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N} .,'’&()/#:;-]*$/u;
export const addressText = (label = 'Address'): TextRule => ({
  format: tidy,
  error: (value, options = {}) => {
    const base = lengthError(label, value, { max: 200, min: 3, ...options });
    if (base) return base;
    const text = value.trim();
    if (text && !ADDRESS.test(text)) return `${label} has a character that is not allowed.`;
    return undefined;
  },
});

/** Free text (descriptions, notes, reasons, messages): any text, but no control characters or markup. */
export const freeText = (label = 'Text'): TextRule => ({
  format: (value) => value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f<>]/g, ''),
  error: (value, options = {}) => lengthError(label, value, { max: 1000, ...options }),
});

/** A search box: no markup, one line, at most 100 characters. */
export const searchText: TextRule = {
  format: (value) => tidy(value).slice(0, 100),
  error: () => undefined,
};

/* ------------------------------------------------------------------ numbers */

export interface NumberOptions {
  required?: boolean;
  min?: number;
  max?: number;
  /** Digits after the decimal point; 0 for whole numbers. */
  decimals?: number;
}

/** Keeps digits (and one decimal point when decimals are allowed), so letters and signs cannot be typed. */
export function formatNumberInput(value: string, decimals = 0): string {
  if (decimals <= 0) return value.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
  const cleaned = value.replace(/[^\d.]/g, '');
  const [whole = '', ...rest] = cleaned.split('.');
  const fraction = rest.join('').slice(0, decimals);
  const head = whole.replace(/^0+(?=\d)/, '');
  return rest.length > 0 ? `${head || '0'}.${fraction}` : head;
}

/** Message for a quantity or amount box, or undefined when it is fine. */
export function numberError(label: string, value: string, { required, min = 0, max = 9_999_999, decimals = 0 }: NumberOptions = {}): string | undefined {
  const text = value.trim();
  if (!text) return required ? `Enter ${label.toLowerCase()}.` : undefined;
  const number = Number(text);
  if (!Number.isFinite(number)) return `${label} must be a number.`;
  if (decimals <= 0 && !Number.isInteger(number)) return `${label} must be a whole number.`;
  if (number < min) return min === 0 ? `${label} cannot be negative.` : `${label} must be at least ${min.toLocaleString('en-US')}.`;
  if (number > max) return `${label} must be at most ${max.toLocaleString('en-US')}.`;
  return undefined;
}

/* ------------------------------------------------------------------ dates */

/** Today as yyyy-mm-dd in the browser's time zone, for the min of "not in the past" date boxes. */
export function todayIso(now = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

/** Message for a date box (yyyy-mm-dd), or undefined when it is fine. */
export function dateError(label: string, value: string, { required, notPast, notFuture }: { required?: boolean; notPast?: boolean; notFuture?: boolean } = {}): string | undefined {
  if (!value) return required ? `Enter ${label.toLowerCase()}.` : undefined;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(new Date(`${value}T00:00:00`).getTime())) return `${label} is not a valid date.`;
  if (notPast && value < todayIso()) return `${label} cannot be in the past.`;
  if (notFuture && value > todayIso()) return `${label} cannot be in the future.`;
  return undefined;
}
