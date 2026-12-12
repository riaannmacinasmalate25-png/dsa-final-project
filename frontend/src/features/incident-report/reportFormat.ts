import type { IncidentFormState } from './types';

/** Text helpers shared by the desktop report steps. */

const pad = (value: number) => String(value).padStart(2, '0');

/** "December 11, 2026" or "2026-12-11" as the yyyy-mm-dd value a date input needs. */
export function toDateInputValue(text: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text;
  const parsed = new Date(text);
  if (!text || Number.isNaN(parsed.getTime())) return '';
  return `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())}`;
}

/** "8:56 PM" or "20:56" as the HH:mm value a time input needs. */
export function toTimeInputValue(text: string): string {
  if (/^\d{2}:\d{2}$/.test(text)) return text;
  const match = /^(\d{1,2}):(\d{2})\s*([AP]M)$/i.exec(text.trim());
  if (!match) return '';
  let hours = Number(match[1]) % 12;
  if (match[3].toUpperCase() === 'PM') hours += 12;
  return `${pad(hours)}:${match[2]}`;
}

/** "Purok 2, Near barangay gate entrance" for Track Status and the dispatch desk. */
export function buildLocationText(purok: string, street: string): string {
  return [purok, street.trim()].filter(Boolean).join(', ');
}

/** Formats typed digits (including +63 / 63 prefixes) as 099X-XXX-XXXX (11-digit PH mobile number). */
export function formatMobileNumber(input: string): string {
  let digits = input.replace(/\D/g, '');
  if (digits.startsWith('63') && digits.length >= 12) {
    digits = `0${digits.slice(2)}`;
  }
  digits = digits.slice(0, 11);
  return [digits.slice(0, 4), digits.slice(4, 7), digits.slice(7)].filter(Boolean).join('-');
}

/** "Juan Dela Cruz Jr." from the step 01 name parts. */
export function fullReporterName(form: Pick<IncidentFormState, 'firstName' | 'middleName' | 'lastName' | 'suffix'>): string {
  const suffix = form.suffix && form.suffix !== 'None' ? form.suffix : '';
  return [form.firstName, form.middleName, form.lastName, suffix]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(' ');
}

/** Adds a tag's text to the end of the description as its own sentence. */
export function appendToDescription(description: string, text: string): string {
  const current = description.trimEnd();
  if (!current) return `${text}.`;
  return `${current}${/[.!?]$/.test(current) ? '' : '.'} ${text}.`;
}

/** Removes an auto-inserted tag sentence from the description when unticked. */
export function removeFromDescription(description: string, text: string): string {
  const escaped = text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`(?:^|\\s+)${escaped}\\.?(?=\\s|$)`, 'g');
  return description.replace(pattern, ' ').replace(/\s{2,}/g, ' ').trim();
}
