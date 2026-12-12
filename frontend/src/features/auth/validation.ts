const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const isEmail = (value: string) => EMAIL.test(value.trim());

/** Inline message for an email field, or undefined when it is fine. Says what is missing, not just "invalid". */
export function emailError(value: string): string | undefined {
  const email = value.trim();
  if (!email) return 'Enter your email.';
  if (/\s/.test(email)) return 'Remove the spaces from your email.';
  const at = email.indexOf('@');
  if (at < 0) return 'Your email needs an @, like juan.delacruz@gmail.com.';
  if (at === 0) return 'Add your name before the @, like juan.delacruz@gmail.com.';
  if (email.indexOf('@', at + 1) >= 0) return 'Use only one @ in your email.';
  const domain = email.slice(at + 1);
  if (!domain) return 'Add the part after the @, like gmail.com.';
  if (!/^[^.]+(\.[^.]+)+$/.test(domain) || !isEmail(email)) return 'Check the part after the @. It should look like gmail.com.';
  return undefined;
}

/** Philippine mobile number: 09XXXXXXXXX or +639XXXXXXXXX, spaces and dashes allowed. */
export const isPhMobile = (value: string) => /^(\+?63|0)9\d{9}$/.test(value.replace(/[\s-]/g, ''));

/**
 * Inline message for a PH mobile field (+63 then 10 digits starting with 9), or undefined when it is fine.
 * An empty optional field is fine.
 */
export function phoneError(value: string, required = true): string | undefined {
  const local = formatPhLocal(value).replace(/-/g, '');
  if (!local) return required ? 'Enter your mobile number.' : undefined;
  if (!local.startsWith('9')) return 'PH mobile numbers start with 9 after +63, e.g. 912-345-6789.';
  if (local.length < 10) return `Enter all 10 digits after +63 (${local.length} so far), e.g. 912-345-6789.`;
  return isPhMobile(`+63${local}`) ? undefined : 'Use a PH mobile number, e.g. 912-345-6789.';
}

/**
 * The 10 digits after +63 of a PH mobile number, as xxx-xxx-xxxx (partial while typing).
 * Accepts what people paste: 0912..., +63 912..., 63912... or 912-345-6789.
 */
export function formatPhLocal(value: string): string {
  const trimmed = value.trim();
  let digits = trimmed.replace(/\D/g, '');
  if (trimmed.startsWith('+63') || (digits.startsWith('63') && digits.length > 10)) digits = digits.slice(2);
  else if (digits.startsWith('0')) digits = digits.slice(1);
  digits = digits.slice(0, 10);
  return [digits.slice(0, 3), digits.slice(3, 6), digits.slice(6)].filter(Boolean).join('-');
}

/** Stored form of a mobile number: "+63 912-345-6789", or '' when empty. */
export const formatPhMobile = (value: string) => {
  const local = formatPhLocal(value);
  return local ? `+63 ${local}` : '';
};
