import criticalIcon from '../../../../assets/incident-report/alert-ticket-critical.svg';
import mediumIcon from '../../../../assets/incident-report/alert-ticket-medium.svg';
import highIcon from '../../../../assets/incident-report/alert-ticket-high.svg';
import lowIcon from '../../../../assets/incident-report/alert-low.svg';
import { useState, type ReactNode } from 'react';
import { formatDateTime } from '../../../../lib/dates';
import { addIncidentFollowUp, buildApiAssetUrl } from '../../../../services/api';
import type { IncidentTicket, TicketPriority, TicketStatus } from '../../../../types/dashboard';

/** Same colours and warning triangles as the desktop priority badge (High uses the darker orange triangle). */
const PRIORITY: Record<TicketPriority, { bg: string; icon: string }> = {
  critical: { bg: 'bg-exit', icon: criticalIcon },
  high: { bg: 'bg-warning', icon: highIcon },
  medium: { bg: 'bg-primary', icon: mediumIcon },
  low: { bg: 'bg-success', icon: lowIcon },
};

/** Same colours as the desktop status pill. */
const STATUS: Record<TicketStatus, { pill: string; dot: string; label: string }> = {
  pending: { pill: 'bg-banner-high/70 text-banner-high-ink', dot: 'bg-warning', label: 'Pending' },
  verified: { pill: 'bg-banner-medium/70 text-banner-medium-ink', dot: 'bg-primary', label: 'Verified' },
  dispatched: { pill: 'bg-status-dispatched text-status-dispatched-ink', dot: 'bg-status-dispatched-ink', label: 'Dispatched' },
  in_progress: { pill: 'bg-status-dispatched text-status-dispatched-ink', dot: 'bg-status-dispatched-ink', label: 'In Progress' },
  resolved: { pill: 'bg-status-resolved text-status-resolved-ink', dot: 'bg-status-resolved-ink', label: 'Resolved' },
  closed: { pill: 'bg-status-resolved text-status-resolved-ink', dot: 'bg-status-resolved-ink', label: 'Closed' },
  duplicate: { pill: 'bg-panel-grey text-ink-soft', dot: 'bg-ink-soft', label: 'Duplicate' },
  rejected: { pill: 'bg-banner-critical/70 text-banner-critical-ink', dot: 'bg-exit', label: 'Rejected' },
};

/** Long places (Figma: "Purok 4, Rizal Street Corner") use the smaller size and wrap. */
const LONG_PLACE = 12;

function formatTimelineDate(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return formatDateTime(parsed);
}

function Detail({ label, value, valueClass, subtext }: { label: string; value: string; valueClass: string; subtext?: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-mobile-ticket-detail tracking-tight text-placeholder">{label}</span>
      <span className={`text-mobile-ticket-detail ${valueClass}`}>{value}</span>
      {subtext && <span className="text-2xs font-semibold text-placeholder">{subtext}</span>}
    </div>
  );
}

/** Status pill on a mobile ticket. */
export function MobileTicketStatus({ status: value, width = 'w-mobile-ticket-status shrink-0' }: { status: TicketStatus; width?: string }) {
  const status = STATUS[value] ?? STATUS.pending;
  return (
    <span
      className={`flex h-mobile-ticket-status-h ${width} items-center justify-center gap-1.5 rounded-pill px-1 text-sm font-semibold whitespace-nowrap shadow-raised ${status.pill}`}
    >
      <span className={`size-mobile-ticket-dot rounded-full ${status.dot}`} />
      {status.label}
    </span>
  );
}

/** Priority badge (CRITICAL, HIGH, ...) with its alert icon on a mobile ticket. */
export function MobileTicketPriority({ priority: value, width = 'w-mobile-ticket-badge shrink-0' }: { priority: TicketPriority; width?: string }) {
  const priority = PRIORITY[value] ?? PRIORITY.medium;
  return (
    <span
      className={`flex h-mobile-ticket-badge-h ${width} items-center justify-center gap-1 rounded-mobile-badge px-1.5 shadow-raised ${priority.bg}`}
    >
      <span className="text-sm font-black text-white uppercase">{value}</span>
      <img src={priority.icon} alt="" className="size-mobile-ticket-alert" />
    </span>
  );
}

/** Category chip (Rescue, Utility, ...) on a mobile ticket. */
export function MobileTicketCategory({ label, width = 'w-mobile-ticket-chip shrink-0' }: { label: string; width?: string }) {
  return (
    <span className={`flex h-mobile-ticket-chip-h ${width} items-center justify-center rounded-mobile-badge border border-chip-border bg-card text-sm font-semibold text-ticket-ink shadow-raised`}>
      {label}
    </span>
  );
}

interface MobileTicketExtrasProps {
  ticket: IncidentTicket;
  onUpdated?: () => void;
}

/** Timeline, follow-up and evidence links under a public mobile ticket. */
export function MobileTicketExtras({ ticket, onUpdated }: MobileTicketExtrasProps) {
  const [expanded, setExpanded] = useState(false);
  const [followUpOpen, setFollowUpOpen] = useState(false);
  const [followUpMessage, setFollowUpMessage] = useState('');
  const [submittingFollowUp, setSubmittingFollowUp] = useState(false);
  const [followUpError, setFollowUpError] = useState<string | null>(null);

  const timeline = ticket.timeline ?? [];
  const evidence = ticket.evidenceFiles ?? [];

  const handleFollowUpSubmit = async () => {
    if (!followUpMessage.trim() || submittingFollowUp) return;
    setSubmittingFollowUp(true);
    setFollowUpError(null);
    try {
      await addIncidentFollowUp(ticket.id, { message: followUpMessage.trim() });
      setFollowUpMessage('');
      setFollowUpOpen(false);
      setExpanded(true);
      onUpdated?.();
    } catch (err) {
      setFollowUpError(err instanceof Error ? err.message : 'Failed to send follow-up.');
    } finally {
      setSubmittingFollowUp(false);
    }
  };

  return (
    <>
      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-ticket-rule pt-3">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="m-btn-compact cursor-pointer border border-outline bg-white text-navy"
        >
          {expanded ? 'Hide Timeline' : `Timeline (${timeline.length})`}
        </button>
        <button
          type="button"
          onClick={() => {
            setExpanded(true);
            setFollowUpOpen((prev) => !prev);
          }}
          className="m-btn-compact cursor-pointer bg-primary text-white"
        >
          Follow-up
        </button>
        {evidence.map((item) => (
          <a
            key={item.attachmentId}
            href={buildApiAssetUrl(item.downloadUrl)}
            target="_blank"
            rel="noreferrer"
            className="m-btn-compact border border-outline bg-white text-primary hover:underline"
          >
            {item.fileName}
          </a>
        ))}
      </div>

      {followUpError && (
        <p role="alert" className="mt-2 text-xs font-semibold text-exit">
          {followUpError}
        </p>
      )}

      {followUpOpen && (
        <div className="mt-2.5 flex gap-2">
          <input
            type="text"
            value={followUpMessage}
            onChange={(event) => setFollowUpMessage(event.target.value)}
            placeholder="Add follow-up update..."
            className="h-9 min-w-0 flex-1 rounded-search border border-outline bg-white px-3 text-xs text-navy outline-none focus:border-primary"
          />
          <button
            type="button"
            onClick={() => void handleFollowUpSubmit()}
            disabled={submittingFollowUp || !followUpMessage.trim()}
            className="m-btn-compact cursor-pointer bg-navy text-white disabled:opacity-50"
          >
            {submittingFollowUp ? '...' : 'Send'}
          </button>
        </div>
      )}

      {expanded && (
        <div className="mt-3 rounded-card border border-ticket-rule bg-white/80 p-3">
          {timeline.length === 0 ? (
            <p className="text-xs text-placeholder">No timeline updates recorded yet.</p>
          ) : (
            <ul className="space-y-2">
              {timeline.map((entry, idx) => (
                <li key={`${entry.createdAt}-${idx}`} className="border-b border-ticket-rule/50 pb-1.5 last:border-b-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-2xs font-extrabold uppercase text-primary">
                      {entry.status} • {entry.eventType.replace(/_/g, ' ')}
                    </span>
                    <span className="text-2xs text-placeholder">{formatTimelineDate(entry.createdAt)}</span>
                  </div>
                  <p className="text-xs font-medium text-navy">{entry.note}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </>
  );
}

interface MobileTicketCardProps {
  ticket: IncidentTicket;
  onUpdated?: () => void;
  /** Shown under the details, such as the admin View Report button. */
  action?: ReactNode;
}

/** Ticket summary on mobile Track Status with timeline, follow-up, evidence, or admin View Report action. */
export function MobileTicketCard({ ticket, onUpdated, action }: MobileTicketCardProps) {
  const longPlace = ticket.location.length > LONG_PLACE;
  // "Utility • Burst Water Main / Major Pipe Leak": the chip keeps the category, the specific incident goes under the row.
  const [mainCategory, ...rest] = ticket.category.split(' • ');
  const subCategory = rest.join(' • ');
  return (
    <article
      aria-labelledby={`mobile-ticket-${ticket.id}`}
      className="flex min-h-mobile-ticket flex-col rounded-mobile-report bg-card px-4 pt-5 pb-4 shadow-raised"
    >
      {/* One 16px inset for every block, and 12px between blocks, so the card reads evenly. */}
      <h2 id={`mobile-ticket-${ticket.id}`} className="text-mobile-ticket-id font-bold text-ink-soft">
        {ticket.id}
      </h2>
      <p className={`mt-1 font-bold text-navy ${longPlace ? 'text-mobile-ticket-place-long' : 'text-mobile-ticket-place'}`}>
        {ticket.location}
      </p>
      {ticket.weatherSummary && (
        <p className="mt-2 w-fit max-w-full rounded-search bg-surface px-2.5 py-0.5 text-2xs font-semibold break-words text-primary">
          Weather Linked: {ticket.weatherSummary}
        </p>
      )}
      {/* Priority, category and status share one line; on narrow phones the category and status shrink. */}
      <div className="mt-3 flex items-center gap-1.5">
        <MobileTicketPriority priority={ticket.priority} />
        <MobileTicketCategory label={mainCategory} width="min-w-0 max-w-mobile-ticket-chip flex-[87_1_0]" />
        <span aria-hidden className="flex-1" />
        <MobileTicketStatus status={ticket.status} width="min-w-0 max-w-mobile-ticket-status flex-[118_1_0]" />
      </div>
      {subCategory && <p className="mt-2 text-xs font-semibold break-words text-primary">{subCategory}</p>}
      <hr className="mt-3 border-ticket-rule" />
      <p className="mt-3 text-sm tracking-tight text-ticket-ink">{ticket.summary}</p>
      <hr className="mt-3 border-ticket-rule" />
      <div className="mt-3 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-x-3 gap-y-3">
        <Detail label="Assigned Response Unit" value={ticket.responseUnit} valueClass="font-bold text-ink-soft" subtext={ticket.responder} />
        <Detail label="Authorities Notified" value={ticket.authoritiesNotified} valueClass="font-semibold text-success" />
        <Detail label={`Reported By (${ticket.reportedAt})`} value={ticket.reportedBy} valueClass="font-semibold text-black" />
        <Detail label="Dispatch Update" value={ticket.dispatchUpdate} valueClass="font-semibold text-primary" />
      </div>

      {!action && <MobileTicketExtras ticket={ticket} onUpdated={onUpdated} />}
      {action && <div className="mt-4">{action}</div>}
    </article>
  );
}
