/** Disability types of RA 7277. The values are the backend's DisabilityType names. */
export const DISABILITY_TYPES = [
  { value: 'VISUAL', label: 'Visual disability' },
  { value: 'HEARING', label: 'Hearing disability' },
  { value: 'SPEECH', label: 'Speech and language impairment' },
  { value: 'PHYSICAL', label: 'Physical / orthopedic disability' },
  { value: 'INTELLECTUAL', label: 'Intellectual disability' },
  { value: 'PSYCHOSOCIAL', label: 'Psychosocial disability' },
  { value: 'LEARNING', label: 'Learning disability' },
  { value: 'CHRONIC_ILLNESS', label: 'Chronic illness' },
  { value: 'OTHER', label: 'Other' },
] as const;

export const disabilityLabel = (value: string) => DISABILITY_TYPES.find((type) => type.value === value)?.label ?? value;

export const SEX_OPTIONS = [
  { value: 'FEMALE', label: 'Female' },
  { value: 'MALE', label: 'Male' },
];

/** Error text for the disability fields of someone who ticked PWD, or an empty object. */
export function disabilityErrors(pwd: boolean, type: string, other: string): { disabilityType?: string; disabilityOther?: string } {
  if (!pwd) return {};
  if (!type) return { disabilityType: 'Select the type of disability.' };
  if (type === 'OTHER' && !other.trim()) return { disabilityOther: 'Describe the disability.' };
  return {};
}
