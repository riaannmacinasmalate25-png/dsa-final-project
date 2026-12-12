import { isSenior } from './age';
import type { VulnerableSector } from './components/AuthFields';
import { disabilityErrors } from './disability';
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
  /** FEMALE or MALE. */
  sex: string;
  contact: string;
  /** Only PWD and Pregnant are ticked; Child and Senior come from the birthday. */
  sectors: VulnerableSector[];
  /** One of DISABILITY_TYPES (features/auth/disability.ts), asked for when PWD is ticked. */
  disabilityType: string;
  /** Said in words when the type is OTHER. */
  disabilityOther: string;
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
  disabilityOther: '',
  idFile: null,
});

/** The ID a member must show, or null: a PWD ID for a person with a disability, a Senior Citizen ID for 60 and over. */
export const requiredMemberId = (member: Pick<HouseholdMember, 'sectors' | 'birthday'>): 'PWD ID' | 'Senior Citizen ID' | null =>
  member.sectors.includes('pwd') ? 'PWD ID' : isSenior(member.birthday) ? 'Senior Citizen ID' : null;

/** `savedIdName` is the ID already on file (Edit Profile), which satisfies the requirement. */
export function memberErrors(member: HouseholdMember, savedIdName?: string): MemberErrors {
  const errors: MemberErrors = {};
  if (!member.firstName.trim()) errors.firstName = 'Required.';
  if (!member.lastName.trim()) errors.lastName = 'Required.';
  if (!member.relationship) errors.relationship = 'Required.';
  if (!member.birthday) errors.birthday = 'Required.';
  if (!member.sex) errors.sex = 'Required.';
  const contact = phoneError(member.contact, false);
  if (contact) errors.contact = contact;
  Object.assign(errors, disabilityErrors(member.sectors.includes('pwd'), member.disabilityType, member.disabilityOther));
  const id = requiredMemberId(member);
  if (id && !member.idFile && !savedIdName) errors.idFile = `Upload the ${id}.`;
  return errors;
}

/** The disability type to save: kept only while PWD is ticked. */
export const savedDisabilityType = (sectors: readonly VulnerableSector[], type: string | undefined) =>
  sectors.includes('pwd') ? (type ?? '') : '';

/**
 * Why a valid ID is needed, when it is: for a senior citizen (from the birthday) or a PWD.
 * `ids` names the IDs to suggest, `idType` the one to pick in the ID type list, `who` says who it is for.
 */
export function priorityIdFor(
  sectors: readonly VulnerableSector[],
  birthday: string,
): { who: string; ids: string; idType: string } | null {
  const pwd = sectors.includes('pwd');
  const senior = isSenior(birthday);
  if (!pwd && !senior) return null;
  const who = pwd && senior ? 'senior citizen with a disability' : pwd ? 'PWD' : 'senior citizen';
  const ids = pwd && senior ? 'PWD ID or Senior Citizen ID' : pwd ? 'PWD ID' : 'Senior Citizen ID';
  return { who, ids, idType: pwd ? 'PWD ID' : 'Senior Citizen ID' };
}
