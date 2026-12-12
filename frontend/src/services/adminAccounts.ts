import { apiFetch } from './api';
import type {
  FamilyMemberDto,
  FamilyMemberInput,
  ProfileUpdatePayload,
  RegisterPayload,
  UserProfileDto,
  UserRole,
} from './auth';

/** The Account Editor's API (/api/admin/users). Reading is open to admin and Mayor; changes are admin-only. */
export const fetchAccounts = () => apiFetch<UserProfileDto[]>('/admin/users');

export const fetchAccount = (id: string) => apiFetch<UserProfileDto>(`/admin/users/${id}`);

export const createAccount = (payload: RegisterPayload, role: UserRole) =>
  apiFetch<UserProfileDto>(`/admin/users?role=${role}`, { method: 'POST', body: JSON.stringify(payload) });

export const updateAccount = (id: string, payload: ProfileUpdatePayload) =>
  apiFetch<UserProfileDto>(`/admin/users/${id}`, { method: 'PUT', body: JSON.stringify(payload) });

export const setAccountFamilyHead = (id: string, familyHead: boolean) =>
  apiFetch<UserProfileDto>(`/admin/users/${id}/family-head`, { method: 'PUT', body: JSON.stringify({ familyHead }) });

export const setAccountActive = (id: string, active: boolean) =>
  apiFetch<UserProfileDto>(`/admin/users/${id}/active`, { method: 'PUT', body: JSON.stringify({ active }) });

export const setAccountRole = (id: string, role: UserRole) =>
  apiFetch<UserProfileDto>(`/admin/users/${id}/role`, { method: 'PUT', body: JSON.stringify({ role }) });

export const resetAccountPassword = (id: string, newPassword: string) =>
  apiFetch<void>(`/admin/users/${id}/password`, { method: 'PUT', body: JSON.stringify({ newPassword }) });

export const addAccountMember = (id: string, payload: FamilyMemberInput) =>
  apiFetch<FamilyMemberDto>(`/admin/users/${id}/family`, { method: 'POST', body: JSON.stringify(payload) });

export const updateAccountMember = (id: string, memberId: string, payload: FamilyMemberInput) =>
  apiFetch<FamilyMemberDto>(`/admin/users/${id}/family/${memberId}`, { method: 'PUT', body: JSON.stringify(payload) });

export const deleteAccountMember = (id: string, memberId: string) =>
  apiFetch<void>(`/admin/users/${id}/family/${memberId}`, { method: 'DELETE' });

/** One line of the admin action log. */
export interface ActionLogEntry {
  id: number;
  actorId: string | null;
  actorName: string | null;
  actorEmail: string | null;
  actorRole: string | null;
  action: 'Created' | 'Updated' | 'Deleted';
  targetType: string;
  targetId: string | null;
  summary: string;
  createdAt: string;
}

export interface ActionLogPage {
  entries: ActionLogEntry[];
  page: number;
  totalPages: number;
  totalEntries: number;
}

export interface ActionLogQuery {
  q?: string;
  action?: string;
  /** yyyy-mm-dd, inclusive */
  from?: string;
  to?: string;
  page?: number;
  size?: number;
}

export function fetchActionLog(query: ActionLogQuery) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== '') params.set(key, String(value));
  }
  return apiFetch<ActionLogPage>(`/admin/action-logs?${params.toString()}`);
}
