import type { IncidentCategory, IncidentResponseDto } from '../../features/incident-report/types';
import { formatDateTime as formatMdyTime } from '../../lib/dates';
import type { IncidentTicket, TicketPriority, TicketStatus } from '../../types/dashboard';
import { findSubCategory, PRIORITY_CRITERIA, PRIORITY_META } from '../incidentTriage';

/**
 * Admin decision / status. "hold" and "escalated" (Figma 2263:14421) have no backend status of their
 * own: both are saved as VERIFIED, and the note on the timeline entry tells them apart.
 */
export type ReviewStatus =
  | 'pending'
  | 'verified'
  | 'dispatched'
  | 'hold'
  | 'escalated'
  | 'ongoing'
  | 'resolved'
  | 'rejected';

export const REVIEW_STATUSES: readonly { value: ReviewStatus; label: string; dot: string }[] = [
  { value: 'pending', label: 'Pending Review', dot: 'bg-review-pending' },
  { value: 'verified', label: 'Verified', dot: 'bg-primary' },
  { value: 'dispatched', label: 'Dispatched', dot: 'bg-status-dispatched-ink' },
  { value: 'ongoing', label: 'On-Going', dot: 'bg-review-ongoing' },
  { value: 'resolved', label: 'Resolved', dot: 'bg-review-resolved' },
  { value: 'rejected', label: 'Rejected / Invalid', dot: 'bg-review-rejected' },
];

const HOLD_LABEL = 'On Hold - Weather Unsafe (Responder Safety)';
const ESCALATED_LABEL = 'Escalated to CDRRMO / Heavy SAR';

/** Label for every decision, including ones the desktop menu doesn't offer (an older ticket may have them). */
export const REVIEW_STATUS_LABELS: Record<ReviewStatus, string> = {
  pending: 'Pending Review',
  verified: 'Verified',
  dispatched: 'Dispatched',
  hold: HOLD_LABEL,
  escalated: ESCALATED_LABEL,
  ongoing: 'On-Going',
  resolved: 'Resolved',
  rejected: 'Rejected / Invalid',
};

/** "Admin decision / status" menu in the View Report footer (Figma 2263:14421). */
export const DECISION_OPTIONS: readonly ReviewStatus[] = ['dispatched', 'hold', 'escalated', 'resolved', 'rejected'];

/** "Assigned response unit" menu in the View Report footer (Figma 2263:14424). */
export const RESPONSE_UNITS: readonly string[] = [
  'Barangay 1 BDRRMC Rescue Team Alpha',
  'Barangay 1 BDRRMC Medical & First Aid',
  'Barangay 1 Tanod / Peace & Order',
  'Bacacay MDRRMO Search & Rescue',
  'BFP Bacacay Fire Station',
  'PNP Bacacay Municipal Police Station',
  'Bacacay Rural Health Unit (RHU) / EMS',
  'LGU Bacacay',
  'ALECO Bacacay Sub-Office / Utility Liaison',
];

export const RESPONSE_UNIT_OPTIONS: readonly string[] = RESPONSE_UNITS;

/**
 * The dispatched responder's name and number have no backend field, so they ride in the
 * admin-only notes as "Responder: Rico N. Mendoza • 0918-442-8810".
 */
const RESPONDER_PREFIX = 'Responder:';

export function formatResponderNote(name: string, contact: string): string {
  const parts = [name.trim(), contact.trim()].filter(Boolean);
  return parts.length > 0 ? `${RESPONDER_PREFIX} ${parts.join(' • ')}` : '';
}

function parseResponderNote(notes: string | null): { name: string; contact: string } {
  if (!notes?.startsWith(RESPONDER_PREFIX)) return { name: '', contact: '' };
  const [name = '', contact = ''] = notes.slice(RESPONDER_PREFIX.length).split('•').map((part) => part.trim());
  return { name, contact };
}

/** "Rico N. Mendoza • 0918-442-8810" under the unit on a ticket card, or undefined. */
function responderLine(notes: string | null): string | undefined {
  const { name, contact } = parseResponderNote(notes);
  return [name, contact].filter(Boolean).join(' • ') || undefined;
}
export interface ReportEvidence {
  fileName: string;
  /** "2.4 MB • Photo • 08:52 PM" */
  meta: string;
  image: string;
  contentType?: string;
}

export interface ReportActivity {
  time: string;
  text: string;
}

/** Everything the View report panel shows for one ticket (Figma 1571:11723). */
export interface IncidentReportDetail {
  submittedAt: string;
  reporter: { name: string; firstName: string; middleName: string; lastName: string; role: string; mobile: string };
  privacy: string;
  category: IncidentCategory;
  /** "Swiftwater / Flash Flood Rescue"; empty for older reports. */
  subCategory: string;
  /** "SLA: < 5 mins dispatch" */
  sla: string;
  /** Why the triage rules gave this priority. */
  priorityBasis: string;
  location: string;
  purok: string;
  landmark: string;
  observedAt: string;
  /** null: authorities were not notified. */
  authorities: string | null;
  weatherSummary?: string | null;
  hazards: readonly string[];
  description: string;
  evidence: ReportEvidence | null;
  activity: readonly ReportActivity[];
  decision: ReviewStatus;
  responseUnit: string;
  responderName: string;
  responderContact: string;
  officerInCharge: string;
  remarks: string;
}

/** One choice in a filter dropdown on the admin Incident Report page. */
export interface ReportFilterOption<T extends string> {
  value: T;
  label: string;
}

export type StatusFilter = 'all' | ReviewStatus;
export type PriorityFilter = 'all' | 'critical' | 'high' | 'medium' | 'low';
export type DateFilter = 'all' | 'today' | 'last24' | 'earlier';

/** Filter dropdowns (Figma 1874:10848 / 1874:10862 / 1874:10870). */
/** Figma 2263:14389. */
export const STATUS_FILTERS: readonly ReportFilterOption<StatusFilter>[] = [
  { value: 'all', label: 'All Statuses' },
  ...(['pending', 'dispatched', 'ongoing', 'resolved', 'rejected'] as const).map((value) => ({
    value,
    label: REVIEW_STATUS_LABELS[value],
  })),
];

export const PRIORITY_FILTERS: readonly ReportFilterOption<PriorityFilter>[] = [
  { value: 'all', label: 'All Priorities' },
  { value: 'critical', label: 'CRITICAL (P1)' },
  { value: 'high', label: 'HIGH (P2)' },
  { value: 'medium', label: 'MEDIUM (P3)' },
  { value: 'low', label: 'LOW (P4)' },
];

export const DATE_FILTERS: readonly ReportFilterOption<DateFilter>[] = [
  { value: 'all', label: 'All Dates & Times' },
  { value: 'today', label: 'Today' },
  { value: 'last24', label: 'Last 24 hours' },
  { value: 'earlier', label: 'Earlier / Previous Days' },
];

interface AdminReportFilterState {
  search: string;
  status: StatusFilter;
  priority: PriorityFilter;
  date: DateFilter;
}

/** A VERIFIED ticket is On Hold or Escalated when its latest VERIFIED note says so. */
function verifiedKind(dto: IncidentResponseDto): ReviewStatus {
  const note = [...(dto.timeline ?? [])].reverse().find((entry) => entry.status.toUpperCase() === 'VERIFIED')?.note ?? '';
  if (note.includes(ESCALATED_LABEL)) return 'escalated';
  if (note.includes(HOLD_LABEL)) return 'hold';
  return 'verified';
}

function toReviewStatus(dto: IncidentResponseDto): ReviewStatus {
  switch (dto.status.toUpperCase()) {
    case 'VERIFIED':
      return verifiedKind(dto);
    case 'DISPATCHED':
      return 'dispatched';
    case 'IN_PROGRESS':
      return 'ongoing';
    case 'RESOLVED':
    case 'CLOSED':
      return 'resolved';
    case 'REJECTED':
    case 'DUPLICATE':
      return 'rejected';
    default:
      return 'pending';
  }
}

export function toBackendReviewStatus(status: ReviewStatus): string {
  switch (status) {
    case 'verified':
    case 'hold':
    case 'escalated':
      return 'VERIFIED';
    case 'dispatched':
      return 'DISPATCHED';
    case 'ongoing':
      return 'IN_PROGRESS';
    case 'resolved':
      return 'RESOLVED';
    case 'rejected':
      return 'REJECTED';
    default:
      return 'PENDING';
  }
}

function toIncidentCategory(category: string): IncidentCategory {
  const lower = category.toLowerCase();
  if (
    lower === 'fire' ||
    lower === 'crime' ||
    lower === 'medical' ||
    lower === 'rescue' ||
    lower === 'utility' ||
    lower === 'other'
  ) {
    return lower;
  }
  if (lower === 'flooding' || lower === 'landslide') return 'rescue';
  return 'other';
}

function formatCategoryLabel(category: string): string {
  const lower = category.toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

function formatDateTime(iso: string | null): string {
  if (!iso) return 'Not specified';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return formatMdyTime(parsed);
}

function formatShortTime(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/** "Purok 2, Near barangay gate entrance" into its purok and landmark. */
function splitLocation(text: string): { purok: string; landmark: string } {
  const comma = text.indexOf(',');
  if (comma < 0) return /^purok/i.test(text) ? { purok: text, landmark: '' } : { purok: '', landmark: text };
  return { purok: text.slice(0, comma).trim(), landmark: text.slice(comma + 1).trim() };
}

/** "Kate Astor Rosin" into first, middle and last name (the backend keeps one full name). */
function splitName(name: string): { firstName: string; middleName: string; lastName: string } {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return { firstName: parts[0] ?? '', middleName: '', lastName: '' };
  return { firstName: parts[0], middleName: parts.slice(1, -1).join(' '), lastName: parts[parts.length - 1] };
}

export function mapIncidentDtoToTicket(dto: IncidentResponseDto): IncidentTicket {
  const category = formatCategoryLabel(dto.category || 'OTHER');
  return {
    id: dto.referenceNumber,
    priority: (dto.priority?.toLowerCase() || 'medium') as TicketPriority,
    category: dto.subCategory ? `${category} • ${dto.subCategory}` : category,
    location:
      [dto.purok, dto.streetLandmark].filter(Boolean).join(', ') ||
      dto.locationText ||
      `GPS (${dto.latitude.toFixed(4)}, ${dto.longitude.toFixed(4)})`,
    status: (dto.status?.toLowerCase() || 'pending') as TicketStatus,
    summary: dto.description,
    responseUnit: dto.assignedResponseUnit || 'Pending Assignment',
    responder: dto.assignedOfficerName || responderLine(dto.adminNotes),
    authoritiesNotified:
      dto.authoritiesNotifiedDetail || (dto.authoritiesNotified ? 'Yes (Police / 911 / BFP)' : 'No (Handled by Barangay Desk)'),
    dispatchUpdate: dto.dispatchUpdate || dto.slaTarget || 'Awaiting dispatch',
    reportedAt: formatDateTime(dto.reportedAt),
    reportedBy: dto.reporterName || (dto.keepConfidential ? 'Confidential Reporter' : 'Unknown Reporter'),
    weatherSummary: dto.weatherSummary || undefined,
    queueingNumber: dto.queueingNumber,
    slaTarget: dto.slaTarget,
    timeline: dto.timeline,
    evidenceFiles: dto.evidenceFiles,
  };
}

export function mapIncidentDtoToDetail(
  dto: IncidentResponseDto,
  resolveAssetUrl: (path: string) => string,
): IncidentReportDetail {
  const primaryEvidence = dto.evidenceFiles?.[0];
  const isVideo = primaryEvidence?.contentType?.startsWith('video/');
  const extraNotes: string[] = [];
  if (dto.visibleHazards) extraNotes.push(`Visible Hazards: ${dto.visibleHazards}`);
  if (dto.estimatedAffectedPeople !== null) {
    extraNotes.push(`Estimated Affected People: ${dto.estimatedAffectedPeople}`);
  }
  const fullDescription = extraNotes.length > 0 ? `${dto.description}\n\n${extraNotes.join(' • ')}` : dto.description;
  const category = toIncidentCategory(dto.category || 'OTHER');
  const priority = (dto.priority?.toLowerCase() || 'medium') as TicketPriority;
  const priorityMeta = PRIORITY_META[priority] ?? PRIORITY_META.medium;
  const subCategory = dto.subCategory ?? '';
  const triage = findSubCategory(category, subCategory || null);
  const criteria = PRIORITY_CRITERIA.find((rule) => rule.title.startsWith(priorityMeta.code));
  const location = dto.locationText || `GPS (${dto.latitude.toFixed(5)}, ${dto.longitude.toFixed(5)})`;
  const responder = parseResponderNote(dto.adminNotes);
  const reporterName = dto.reporterName || 'Unknown Reporter';

  return {
    submittedAt: formatDateTime(dto.reportedAt),
    reporter: {
      name: reporterName,
      ...splitName(dto.reporterName ?? ''),
      role: dto.reporterAffiliation || 'Barangay Resident',
      mobile: dto.reporterContact || 'No contact provided',
    },
    privacy: dto.keepConfidential ? 'Confidential (hidden from public logs)' : 'Publicly visible on community logs',
    category,
    subCategory,
    sla: dto.slaTarget ? `SLA: ${dto.slaTarget}` : priorityMeta.sla,
    priorityBasis: triage?.basis ?? criteria?.body ?? '',
    location:
      [dto.purok, dto.streetLandmark].filter(Boolean).join(', ') ||
      location,
    purok: dto.purok || splitLocation(location).purok,
    landmark: dto.streetLandmark || splitLocation(location).landmark,
    observedAt: formatDateTime(dto.observedAt ?? dto.reportedAt),
    authorities: dto.authoritiesNotified ? dto.authoritiesNotifiedDetail || 'YES — Authorities Notified' : null,
    weatherSummary: dto.weatherSummary ?? null,
    hazards: dto.hazardTags ?? [],
    description: fullDescription,
    evidence: primaryEvidence
      ? {
          fileName: primaryEvidence.fileName,
          meta: `${formatFileSize(primaryEvidence.fileSizeBytes)} • ${isVideo ? 'Video' : 'Photo'} • ${formatShortTime(primaryEvidence.uploadedAt)}`,
          image: resolveAssetUrl(primaryEvidence.downloadUrl),
          contentType: primaryEvidence.contentType,
        }
      : null,
    activity:
      dto.timeline.length > 0
        ? dto.timeline.map((item) => ({
            time: formatShortTime(item.createdAt),
            text: item.note,
          }))
        : [{ time: formatShortTime(dto.reportedAt), text: 'Incident report submitted.' }],
    decision: toReviewStatus(dto),
    responseUnit: dto.assignedResponseUnit ?? '',
    responderName: responder.name,
    responderContact: responder.contact,
    officerInCharge: dto.assignedOfficerName ?? responder.name ?? '',
    remarks: dto.dispatchUpdate ?? '',
  };
}

function matchesDate(reportedIso: string, date: DateFilter): boolean {
  if (date === 'all') return true;
  const parsed = new Date(reportedIso);
  if (Number.isNaN(parsed.getTime())) return true;
  const now = new Date();
  const sameDay =
    parsed.getFullYear() === now.getFullYear() &&
    parsed.getMonth() === now.getMonth() &&
    parsed.getDate() === now.getDate();
  if (date === 'today') return sameDay;
  if (date === 'last24') return now.getTime() - parsed.getTime() <= 24 * 60 * 60 * 1000;
  return !sameDay;
}

export function matchesAdminReportFilters(
  dto: IncidentResponseDto,
  { search, status, priority, date }: AdminReportFilterState,
): boolean {
  const query = search.trim().toLowerCase();
  const reviewStatus = toReviewStatus(dto);
  return (
    (status === 'all' || reviewStatus === status) &&
    (priority === 'all' || dto.priority.toLowerCase() === priority) &&
    matchesDate(dto.reportedAt, date) &&
    (!query ||
      dto.referenceNumber.toLowerCase().includes(query) ||
      dto.queueingNumber.toLowerCase().includes(query) ||
      (dto.locationText ?? '').toLowerCase().includes(query) ||
      (dto.purok ?? '').toLowerCase().includes(query) ||
      (dto.streetLandmark ?? '').toLowerCase().includes(query) ||
      (dto.subCategory ?? '').toLowerCase().includes(query) ||
      (dto.reporterName ?? '').toLowerCase().includes(query) ||
      dto.description.toLowerCase().includes(query))
  );
}
