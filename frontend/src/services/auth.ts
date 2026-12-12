import type { IncidentResponseDto } from '../features/incident-report/types';
import { apiFetch } from './api';

export type UserRole = 'CITIZEN' | 'ADMIN' | 'MAYOR';
export type VulnerabilityCategory = 'REGULAR' | 'PWD' | 'SENIOR' | 'PREGNANT' | 'CHILDREN';

export const VULNERABILITY_CATEGORY_OPTIONS: readonly {
  value: VulnerabilityCategory;
  label: string;
  description: string;
}[] = [
  { value: 'REGULAR', label: 'Regular', description: 'No special vulnerability classification' },
  { value: 'PWD', label: 'PWD', description: 'Person with Disability' },
  { value: 'SENIOR', label: 'Senior', description: 'Senior Citizen (60+)' },
  { value: 'PREGNANT', label: 'Pregnant', description: 'Pregnant or Lactating' },
  { value: 'CHILDREN', label: 'Children', description: 'Child / Infant / Minor dependent' },
];

export const FAMILY_RELATIONSHIP_OPTIONS: readonly string[] = [
  'Spouse',
  'Child',
  'Parent/Guardian',
  'Sibling',
  'Relative',
  'Dependent',
  'Other',
];

export const PUROK_OPTIONS: readonly string[] = ['Purok 1', 'Purok 2', 'Purok 3'];

export function composeAddress(streetAddress: string, purok: string): string {
  const street = streetAddress.trim();
  const cleanPurok = purok.trim() || PUROK_OPTIONS[0];
  return street ? `${street}, ${cleanPurok}` : cleanPurok;
}

export function splitAddress(fullAddress: string | null | undefined): { streetAddress: string; purok: string } {
  const raw = (fullAddress ?? '').trim();
  if (!raw) return { streetAddress: '', purok: PUROK_OPTIONS[0] };
  const match = raw.match(/\bPurok\s*([1-3])\b/i);
  const purok = match ? `Purok ${match[1]}` : PUROK_OPTIONS[0];
  const street = raw
    .replace(/\bPurok\s*[1-3]\b/i, '')
    .replace(/^[\s,]+|[\s,]+$/g, '')
    .replace(/,\s*,+/g, ',')
    .trim();
  return { streetAddress: street, purok };
}

export interface FamilyMemberDto {
  id: string;
  fullName: string;
  firstName: string | null;
  middleName: string | null;
  lastName: string | null;
  relationship: string;
  birthday: string | null;
  age: number | null;
  category: VulnerabilityCategory;
  categories?: VulnerabilityCategory[];
  sex?: string | null;
  disabilityType?: string | null;
  disabilityOther?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FamilyMemberInput {
  firstName: string;
  middleName?: string;
  lastName: string;
  relationship: string;
  birthday?: string | null;
  category: VulnerabilityCategory;
  categories?: VulnerabilityCategory[];
  sex?: string;
  disabilityType?: string;
  disabilityOther?: string;
}

export interface HouseholdSummaryDto {
  totalFamilySize: number;
  regularCount: number;
  pwdCount: number;
  seniorCount: number;
  pregnantCount: number;
  childrenCount: number;
  hasPwd: boolean;
  hasSenior: boolean;
  hasPregnant: boolean;
  hasChildren: boolean;
  recommendedPriority: 'LOW' | 'MEDIUM' | 'HIGH';
}

export interface UserProfileDto {
  id: string;
  urn?: string | null;
  email: string;
  username: string | null;
  fullName: string;
  firstName: string | null;
  middleName: string | null;
  middleInitial: string | null;
  lastName: string | null;
  birthday: string | null;
  age: number | null;
  address: string;
  purok?: string;
  contactNumber: string;
  primaryCategory: VulnerabilityCategory;
  categories?: VulnerabilityCategory[];
  role: UserRole;
  familyMembers: FamilyMemberDto[];
  householdSummary: HouseholdSummaryDto;
  sex?: string | null;
  disabilityType?: string | null;
  disabilityOther?: string | null;
  active?: boolean;
  /** Only family heads join relief distribution; an admin sets it. */
  familyHead?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponseDto {
  token: string;
  tokenType: string;
  user: UserProfileDto;
}

export interface RegisterPayload {
  email: string;
  username?: string;
  password: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  birthday?: string | null;
  address: string;
  purok?: string;
  contactNumber: string;
  primaryCategory: VulnerabilityCategory;
  categories?: VulnerabilityCategory[];
  familyMembers?: FamilyMemberInput[];
  sex?: string;
  disabilityType?: string;
  disabilityOther?: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface ProfileUpdatePayload {
  email?: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  birthday?: string | null;
  address: string;
  purok?: string;
  contactNumber: string;
  primaryCategory: VulnerabilityCategory;
  categories?: VulnerabilityCategory[];
  sex?: string;
  disabilityType?: string;
  disabilityOther?: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export interface MyReliefRequestDto {
  id: number;
  referenceNumber: string;
  representativeName: string;
  address: string | null;
  contactNumber: string | null;
  householdSize: number | null;
  priorityLevel: string;
  queueNumber: number | null;
  claimStatus: string;
  batchNumber: number;
  scheduleDate: string | null;
  scheduleTime: string | null;
  site: string | null;
  vulnerabilities: string[];
  submittedAt: string;
}

export const registerAccount = (payload: RegisterPayload) =>
  apiFetch<AuthResponseDto>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const loginAccount = (payload: LoginPayload) =>
  apiFetch<AuthResponseDto>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const fetchCurrentUser = () => apiFetch<UserProfileDto>('/auth/me', { method: 'GET' });

export const fetchProfile = () => apiFetch<UserProfileDto>('/profile', { method: 'GET' });

export const updateProfile = (payload: ProfileUpdatePayload) =>
  apiFetch<UserProfileDto>('/profile', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });

export const changePassword = (payload: ChangePasswordPayload) =>
  apiFetch<{ message: string }>('/profile/password', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });

export const addFamilyMember = (payload: FamilyMemberInput) =>
  apiFetch<FamilyMemberDto>('/profile/family', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const updateFamilyMember = (id: string, payload: FamilyMemberInput) =>
  apiFetch<FamilyMemberDto>(`/profile/family/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });

export const deleteFamilyMember = (id: string) =>
  apiFetch<void>(`/profile/family/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });

export const fetchMyReliefRequests = () => apiFetch<MyReliefRequestDto[]>('/profile/relief-requests', { method: 'GET' });

export const fetchMyIncidents = () => apiFetch<IncidentResponseDto[]>('/profile/incidents', { method: 'GET' });

export const fetchAdminUsers = () => apiFetch<UserProfileDto[]>('/admin/users', { method: 'GET' });
