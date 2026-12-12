import type { VulnerableSector } from './components/AuthFields';
import { phoneError } from './validation';

export interface HouseholdMember {
  /** Stable React key, so removing members from the end keeps what was typed in the others. */
  key: string;
  firstName: string;
  /** Optional; asked for on Edit Profile. */
  middleName: string;
  lastName: string;
  relationship: string;
  birthday: string;
  sex: string;
  contact: string;
  sectors: VulnerableSector[];
  /** One of DISABILITY_TYPES, asked for when PWD is ticked. */
  disabilityType: string;
  idFile: File | null;
}

export const SEXES = [
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' },
];

export type MemberErrors = Partial<Record<keyof HouseholdMember, string>>;

let nextKey = 0;

export const emptyMember = (): HouseholdMember => ({
  key: `member-${nextKey++}`,
  firstName: '',
  middleName: '',
  lastName: '',
  relationship: '',
  birthday: '',
  sex: '',
  contact: '',
  sectors: [],
  disabilityType: '',
  idFile: null,
});

/**
 * A member's problems. `idOnFile` is true on Edit Profile when an ID was uploaded before,
 * so a senior or PWD member doesn't have to upload it again.
 */
export function memberErrors(member: HouseholdMember, idOnFile = false): MemberErrors {
  const errors: MemberErrors = {};
  if (!member.firstName.trim()) errors.firstName = 'Required.';
  if (!member.lastName.trim()) errors.lastName = 'Required.';
  if (!member.relationship) errors.relationship = 'Required.';
  if (!member.birthday) errors.birthday = 'Required.';
  if (!member.sex) errors.sex = 'Required.';
  const contact = phoneError(member.contact, false);
  if (contact) errors.contact = contact;
  if (member.sectors.includes('pwd') && !member.disabilityType) errors.disabilityType = 'Choose the type of disability.';
  const idFor = priorityIdFor(member.sectors, member.birthday);
  if (idFor && !member.idFile && !idOnFile) errors.idFile = `Upload a valid ID. It is required for a ${idFor.who}.`;
  return errors;
}

/** Age in whole years on `today`, or null without a valid birthday. */
export function ageOn(birthday: string, today = new Date()): number | null {
  const born = birthday ? new Date(`${birthday}T00:00:00`) : null;
  if (!born || Number.isNaN(born.getTime())) return null;
  let age = today.getFullYear() - born.getFullYear();
  const beforeBirthday =
    today.getMonth() < born.getMonth() || (today.getMonth() === born.getMonth() && today.getDate() < born.getDate());
  if (beforeBirthday) age -= 1;
  return age;
}

export type AgeGroup = 'child' | 'adult' | 'senior';

/** Child below 18, Senior citizen at 60 and over, Adult in between; null until a birthday is entered. */
export function ageGroupOf(birthday: string, today = new Date()): AgeGroup | null {
  const age = ageOn(birthday, today);
  if (age === null || age < 0) return null;
  return age < 18 ? 'child' : age >= 60 ? 'senior' : 'adult';
}

export const AGE_GROUP_LABELS: Record<AgeGroup, string> = {
  child: 'Child (below 18)',
  adult: 'Adult (18 to 59)',
  senior: 'Senior citizen (60+)',
};

/**
 * Why a valid ID is needed, when it is: for a senior citizen (from the birthday) or a PWD.
 * `ids` names the IDs to suggest, `idType` the one to pick in the ID type list, `prompt` the sentence shown by the upload.
 */
export function priorityIdFor(
  sectors: readonly VulnerableSector[],
  birthday: string,
): { who: string; ids: string; idType: string; prompt: string } | null {
  const pwd = sectors.includes('pwd');
  const senior = ageGroupOf(birthday) === 'senior';
  if (!pwd && !senior) return null;
  const who = pwd && senior ? 'senior citizen with a disability' : pwd ? 'PWD' : 'senior citizen';
  const ids = pwd && senior ? 'PWD ID or Senior Citizen ID' : pwd ? 'PWD ID' : 'Senior Citizen ID';
  return { who, ids, idType: pwd ? 'PWD ID' : 'Senior Citizen ID', prompt: `Required for a ${who}. A ${ids} is best.` };
}

/** Sectors that follow from the birthday: never ticked by hand, worked out with withAgeSectors. */
export const AGE_SECTORS: readonly VulnerableSector[] = ['child', 'senior'];

/**
 * The sectors with Child (below 18) and Senior citizen (60+) worked out from the birthday,
 * replacing whatever was ticked for them. Without a birthday, neither is set.
 */
export function withAgeSectors(sectors: readonly VulnerableSector[], birthday: string, today = new Date()): VulnerableSector[] {
  const rest = sectors.filter((sector) => !AGE_SECTORS.includes(sector));
  const group = ageGroupOf(birthday, today);
  if (group === 'child') return ['child', ...rest];
  if (group === 'senior') return ['senior', ...rest];
  return rest;
}

/** The disability type to save: kept only while PWD is ticked. */
export const savedDisabilityType = (sectors: readonly VulnerableSector[], type: string | undefined) =>
  sectors.includes('pwd') ? (type ?? '') : '';
