import type { ClaimStatus, HouseholdRequest, QueuePriority, UploadedDocument, Vulnerability } from '../data/admin/queue';
import { apiFetch, apiUrl } from './api';

/* Shapes returned by AdminReliefQueueController (/api/admin/relief-queue). */

/** The current relief batch (Distribution Configuration card). */
export interface DistributionDto {
  batchNumber: number;
  /** "2026-12-15" */
  date: string | null;
  /** "09:30:00" */
  time: string | null;
  location: string | null;
  /** How many households can register in this batch. */
  capacity: number | null;
  /** Households registered in this batch so far. */
  registered: number;
  /** Registration open (banner on). */
  active: boolean;
  full: boolean;
  /** Inventory bundle this batch gives out (each claim takes one). Missing on older backends. */
  bundleId?: number | null;
  bundleName?: string | null;
  /** Ready bundles left in Inventory > Bundles. */
  bundleReady?: number | null;
}

/** An inventory bundle the admin can choose for a batch. */
export interface ReliefBundleOptionDto {
  id: number;
  name: string;
  ready: number;
}

export const fetchReliefBundleOptions = (signal?: AbortSignal) =>
  apiFetch<ReliefBundleOptionDto[]>('/admin/relief-queue/bundles', { method: 'GET', signal });

export interface BatchConfigInput {
  /** "2026-12-15" */
  date: string;
  /** "09:30", or "" for not set */
  time: string;
  location: string;
  capacity: number | null;
  bundleId: number | null;
}

export interface ServingSlotDto {
  queueNumber: number;
  referenceNumber: string;
  priorityLevel: string;
}

export interface AdminOverviewDto {
  distribution: DistributionDto | null;
  serving: ServingSlotDto | null;
  next: ServingSlotDto | null;
  priorityTotals: { high: number; mid: number; low: number };
  counts: { all: number; unclaimed: number; claimed: number };
}

interface AdminDocumentDto {
  kind: string;
  label: string;
  fileName: string;
  sizeBytes: number;
  /** Path under the API, e.g. "/admin/relief-queue/requests/4/documents/pwdId". */
  url: string;
}

interface AdminRequestDto {
  id: number;
  referenceNumber: string;
  representativeName: string;
  firstName?: string | null;
  middleInitial?: string | null;
  lastName?: string | null;
  batchNumber?: number | null;
  priorityLevel: string;
  /** Current place in line; null once claimed. */
  queueNumber: number | null;
  /** ISO with offset, e.g. "2026-12-09T08:15:30.123+08:00" */
  submittedAt: string | null;
  scheduleDate: string | null;
  scheduleTime: string | null;
  site: string | null;
  claimStatus: string;
  contactNumber: string | null;
  age: number | null;
  householdSize: number | null;
  vulnerabilities: string[];
  documents: AdminDocumentDto[];
  address?: string | null;
  packageName?: string | null;
  packageContents?: string | null;
}

export const fetchAdminOverview = (signal?: AbortSignal) =>
  apiFetch<AdminOverviewDto>('/admin/relief-queue/overview', { method: 'GET', signal });

/** Without a batch: the live list. With a batch number: that batch's history, claimed records included. */
export const fetchAdminRequests = (signal?: AbortSignal, batch?: number | null) =>
  apiFetch<AdminRequestDto[]>(`/admin/relief-queue/requests${batch != null ? `?batch=${batch}` : ''}`, { method: 'GET', signal });

/** One release of relief goods (history menu). */
export interface BatchSummaryDto {
  batchNumber: number;
  /** When the admin released (opened) it; null if never opened yet. */
  openedAt: string | null;
  closedAt: string | null;
  active: boolean;
  distributionDate: string | null;
  scheduleTime: string | null;
  location: string | null;
  capacity: number | null;
  registered: number;
}

export const fetchBatchHistory = (signal?: AbortSignal) =>
  apiFetch<BatchSummaryDto[]>('/admin/relief-queue/batches', { method: 'GET', signal });

/** "Batch 02" */
export const batchLabel = (n: number) => `Batch ${String(n).padStart(2, '0')}`;

/** ISO with offset -> "Dec. 8, 2026 · 7:40 PM" in local time, or null. */
export function releasedLabel(iso: string | null): string | null {
  const date = iso ? new Date(iso) : null;
  if (!date || Number.isNaN(date.getTime())) return null;
  const hour = date.getHours() % 12 === 0 ? 12 : date.getHours() % 12;
  const time = `${hour}:${String(date.getMinutes()).padStart(2, '0')} ${date.getHours() < 12 ? 'AM' : 'PM'}`;
  return `${SHORT_MONTHS[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()} · ${time}`;
}

/** Saves the Distribution Configuration. Field errors come back as ApiError body { message, errors }. */
export const saveBatchConfig = (input: BatchConfigInput) =>
  apiFetch<DistributionDto>('/admin/relief-queue/batch', { method: 'PUT', body: JSON.stringify(input) });

export const activateBatch = () => apiFetch<DistributionDto>('/admin/relief-queue/batch/activate', { method: 'POST' });

export const deactivateBatch = () => apiFetch<DistributionDto>('/admin/relief-queue/batch/deactivate', { method: 'POST' });

export const markRequestClaimed = (id: number) =>
  apiFetch<void>(`/admin/relief-queue/requests/${id}/claim`, { method: 'POST' });

/* ---------------------------------------------------------------- mapping to the page's types */

const LONG_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const SHORT_MONTHS = ['Jan.', 'Feb.', 'Mar.', 'Apr.', 'May', 'Jun.', 'Jul.', 'Aug.', 'Sep.', 'Oct.', 'Nov.', 'Dec.'];

export const NOT_SET = 'To be announced';

export function toQueuePriority(level: string | null | undefined): QueuePriority {
  switch ((level ?? '').toUpperCase()) {
    case 'HIGH':
      return 'high';
    case 'MEDIUM':
    case 'MID':
      return 'mid';
    default:
      return 'low';
  }
}

/** 1 -> "Q01" */
export const queueLabel = (n: number | null | undefined) => (n == null ? '—' : `Q${String(n).padStart(2, '0')}`);

/** "2026-12-15" -> "Dec. 15, 2026" (config card) */
export function shortDate(iso: string | null | undefined): string {
  if (!iso) return NOT_SET;
  const [y, m, d] = iso.split('-').map(Number);
  return y && m && d ? `${SHORT_MONTHS[m - 1]} ${d}, ${y}` : NOT_SET;
}

/** "2026-12-15" -> "December 15, 2026" (table) */
function longDate(iso: string | null): string {
  if (!iso) return NOT_SET;
  const [y, m, d] = iso.split('-').map(Number);
  return y && m && d ? `${LONG_MONTHS[m - 1]} ${d}, ${y}` : NOT_SET;
}

/** "09:30:00" -> "9:30 AM" */
export function timeLabel(time: string | null): string {
  if (!time) return 'Time TBA';
  const [h, min] = time.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(min)) return 'Time TBA';
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(min).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

/** ISO with offset -> local "YYYY-MM-DDTHH:mm", the format the table and popup already parse. */
function localStamp(iso: string | null): string {
  const date = iso ? new Date(iso) : null;
  if (!date || Number.isNaN(date.getTime())) return '1970-01-01T00:00';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** "09171234567" -> "0917 123 4567" */
function contactLabel(value: string | null): string {
  const digits = (value ?? '').replace(/\D/g, '');
  if (!digits) return 'Not provided';
  return digits.length === 11 ? `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}` : value ?? '';
}

function sizeLabel(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

const VULNERABILITIES: readonly Vulnerability[] = ['pwd', 'senior', 'single-parent', 'pregnant', 'children'];

function toDocument(dto: AdminDocumentDto): UploadedDocument {
  return {
    name: dto.label,
    image: apiUrl(dto.url),
    size: sizeLabel(dto.sizeBytes),
    isPdf: dto.fileName.toLowerCase().endsWith('.pdf'),
    live: true,
  };
}

export function toHouseholdRequest(dto: AdminRequestDto): HouseholdRequest {
  const status: ClaimStatus = dto.claimStatus?.toUpperCase() === 'CLAIMED' ? 'claimed' : 'unclaimed';
  return {
    id: dto.id,
    referenceNo: dto.referenceNumber,
    representative: dto.representativeName,
    firstName: dto.firstName ?? undefined,
    middleInitial: dto.middleInitial ?? undefined,
    lastName: dto.lastName ?? undefined,
    batchNumber: dto.batchNumber ?? undefined,
    scheduleIso: dto.scheduleDate,
    age: dto.age,
    householdSize: dto.householdSize,
    priority: toQueuePriority(dto.priorityLevel),
    queueNo: status === 'claimed' ? '—' : queueLabel(dto.queueNumber),
    submittedAt: localStamp(dto.submittedAt),
    distributionDate: longDate(dto.scheduleDate),
    distributionSlot: dto.scheduleDate ? timeLabel(dto.scheduleTime) : '',
    status,
    contact: contactLabel(dto.contactNumber),
    address: dto.address || 'Not provided',
    packageName: dto.packageName,
    packageContents: dto.packageContents,
    vulnerabilities: VULNERABILITIES.filter((v) => dto.vulnerabilities?.includes(v)),
    documents: (dto.documents ?? []).map(toDocument),
  };
}

/* Household details from registered citizen accounts */

export interface HeadOfHouseholdDto {
  fullName: string;
  urn: string | null;
  birthday: string | null;
  age: number | null;
  contactNumber: string | null;
  address: string | null;
  categories: string[];
}

export interface HouseholdMemberDto {
  fullName: string;
  relationship: string;
  birthday: string | null;
  age: number | null;
  categories: string[];
}

export interface HouseholdDetailsDto {
  reliefRequestId: number;
  referenceNumber: string;
  linkedAccount: boolean;
  householdSize: number | null;
  headOfHousehold: HeadOfHouseholdDto | null;
  familyMembers: HouseholdMemberDto[];
}

export const fetchHouseholdDetails = (
  id: number,
  signal?: AbortSignal
) =>
  apiFetch<HouseholdDetailsDto>(
    `/admin/relief-queue/requests/${id}/household`,
    {
      method: 'GET',
      signal,
    }
  );