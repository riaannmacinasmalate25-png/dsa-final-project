/** Child and Senior are never ticked: they follow from the birthday (under 18, and 60 or over). */
export const MINOR_BELOW_AGE = 18;
export const SENIOR_FROM_AGE = 60;

/** Whole years from a yyyy-mm-dd birthday to today, or null when the date is missing or invalid. */
export function ageFromBirthday(birthday: string, today: Date = new Date()): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthday);
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  let age = today.getFullYear() - year;
  if (today.getMonth() + 1 < month || (today.getMonth() + 1 === month && today.getDate() < day)) age -= 1;
  return age >= 0 ? age : null;
}

export const isSenior = (birthday: string) => (ageFromBirthday(birthday) ?? -1) >= SENIOR_FROM_AGE;
export const isMinor = (birthday: string) => {
  const age = ageFromBirthday(birthday);
  return age !== null && age < MINOR_BELOW_AGE;
};

/** "Senior citizen (68)", "Child (9)" or null, for the note under a birthday field. */
export function autoCategoryLabel(birthday: string): string | null {
  const age = ageFromBirthday(birthday);
  if (age === null) return null;
  if (age >= SENIOR_FROM_AGE) return `Senior citizen (${age})`;
  if (age < MINOR_BELOW_AGE) return `Child (${age})`;
  return null;
}
