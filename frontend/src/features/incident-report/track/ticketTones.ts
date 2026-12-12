import type { TicketPriority, TicketStatus } from '../../../types/dashboard';

/**
 * Status pill (Figma 653:2071, STATUSES symbol). The design's "Hold / Escalated" has no backend status,
 * so a VERIFIED ticket (reviewed, waiting for dispatch) shows it.
 */
export const TICKET_STATUS_META: Record<TicketStatus, { pill: string; dot: string; label: string }> = {
  pending: { pill: 'bg-ticket-pending text-ticket-pending-ink', dot: 'bg-ticket-pending-ink', label: 'Pending Review' },
  verified: { pill: 'bg-ticket-hold text-ticket-hold-ink', dot: 'bg-ticket-hold-ink', label: 'Hold / Escalated' },
  dispatched: { pill: 'bg-ticket-dispatched text-ticket-dispatched-ink', dot: 'bg-ticket-dispatched-ink', label: 'Dispatched' },
  in_progress: { pill: 'bg-ticket-ongoing text-ticket-ongoing-ink', dot: 'bg-ticket-ongoing-ink', label: 'On-Going' },
  resolved: { pill: 'bg-ticket-resolved text-ticket-resolved-ink', dot: 'bg-ticket-resolved-ink', label: 'Resolved' },
  closed: { pill: 'bg-ticket-resolved text-ticket-resolved-ink', dot: 'bg-ticket-resolved-ink', label: 'Resolved' },
  duplicate: { pill: 'bg-ticket-rejected text-ticket-rejected-ink', dot: 'bg-ticket-rejected-ink', label: 'Rejected / Invalid' },
  rejected: { pill: 'bg-ticket-rejected text-ticket-rejected-ink', dot: 'bg-ticket-rejected-ink', label: 'Rejected / Invalid' },
};

/** Outlined priority badge, e.g. "CRITICAL (P1)" (Figma 653:2071, PRIORITY LEVELS symbol). */
export const TICKET_PRIORITY_TONES: Record<TicketPriority, { label: string; tone: string }> = {
  critical: { label: 'CRITICAL (P1)', tone: 'border-priority-critical text-priority-critical' },
  high: { label: 'HIGH (P2)', tone: 'border-warning text-warning' },
  medium: { label: 'MEDIUM (P3)', tone: 'border-ticket-medium text-ticket-medium' },
  low: { label: 'LOW (P4)', tone: 'border-ticket-low text-ticket-low' },
};
