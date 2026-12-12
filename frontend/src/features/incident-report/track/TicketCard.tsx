import { useState, type ReactNode } from 'react';
import { freeText, thingName } from '../../../lib/fieldRules';
import { formatDateTime } from '../../../lib/dates';
import { addIncidentFollowUp, buildApiAssetUrl, updateIncidentStatus } from '../../../services/api';
import type { IncidentTicket } from '../../../types/dashboard';
import { TicketCategoryChip } from './TicketCategoryChip';
import { TicketDetail } from './TicketDetail';
import { TicketPriorityBadge } from './TicketPriorityBadge';
import { TicketStatusPill } from './TicketStatusPill';

interface TicketCardProps {
  ticket: IncidentTicket;
  isAdmin?: boolean;
  onUpdated?: () => void;
  /** Button at the bottom right, under a rule (admin: View Report, Figma 2263:14302). */
  action?: ReactNode;
}

const ADMIN_STATUS_OPTIONS = ['PENDING', 'VERIFIED', 'DISPATCHED', 'IN_PROGRESS', 'RESOLVED', 'DUPLICATE', 'REJECTED'] as const;

function formatTimelineDate(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return formatDateTime(parsed);
}

/** Ticket card on Track Status with expandable timeline, follow-up submission, evidence links, and admin action/dispatch controls. */
export function TicketCard({ ticket, isAdmin = false, onUpdated, action }: TicketCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [followUpOpen, setFollowUpOpen] = useState(false);
  const [followUpMessage, setFollowUpMessage] = useState('');
  const [submittingFollowUp, setSubmittingFollowUp] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const [adminStatus, setAdminStatus] = useState(ticket.status.toUpperCase());
  const [responseUnit, setResponseUnit] = useState(
    ticket.responseUnit === 'Pending Assignment' ? '' : ticket.responseUnit,
  );
  const [dispatchUpdate, setDispatchUpdate] = useState(
    ticket.dispatchUpdate === 'Awaiting dispatch' ? '' : ticket.dispatchUpdate,
  );
  const [savingAdmin, setSavingAdmin] = useState(false);

  const handleFollowUpSubmit = async () => {
    if (!followUpMessage.trim() || submittingFollowUp) return;
    setSubmittingFollowUp(true);
    setActionError(null);
    try {
      await addIncidentFollowUp(ticket.id, { message: followUpMessage.trim() });
      setFollowUpMessage('');
      setFollowUpOpen(false);
      setExpanded(true);
      onUpdated?.();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to send follow-up.');
    } finally {
      setSubmittingFollowUp(false);
    }
  };

  const handleAdminSave = async () => {
    if (savingAdmin) return;
    setSavingAdmin(true);
    setActionError(null);
    try {
      await updateIncidentStatus(ticket.id, {
        status: adminStatus,
        assignedResponseUnit: responseUnit.trim(),
        dispatchUpdate: dispatchUpdate.trim(),
        adminNotes: dispatchUpdate.trim(),
      });
      onUpdated?.();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to update ticket status.');
    } finally {
      setSavingAdmin(false);
    }
  };

  const timeline = ticket.timeline ?? [];
  const evidence = ticket.evidenceFiles ?? [];

  return (
    <article
      aria-labelledby={`ticket-${ticket.id}`}
      className={`flex w-full flex-col rounded-sheet bg-card pt-6.5 pr-8 pb-6 pl-8.5 shadow-raised ${action ? 'min-h-91' : 'min-h-73.75'}`}
    >
      <div className="flex items-center gap-4">
        <h2 id={`ticket-${ticket.id}`} className="font-heading text-card-title text-ink-soft tabular-nums">
          {ticket.id}
        </h2>
        <TicketPriorityBadge priority={ticket.priority} />
        <TicketCategoryChip label={ticket.category} />
        <span className="ml-auto">
          <TicketStatusPill status={ticket.status} />
        </span>
      </div>
      <p className="mt-2 text-card-title font-bold text-navy">{ticket.location}</p>
      {ticket.weatherSummary && (
        <p className="mt-1 inline-flex w-fit items-center gap-1.5 rounded-pill bg-surface px-3 py-0.5 text-xs font-semibold text-primary">
          Weather Linked: {ticket.weatherSummary}
        </p>
      )}
      <div className="flex flex-col">
        <hr className="mt-3 border-ticket-rule" />
        <p className="my-3.5 text-body leading-normal text-ticket-ink">{ticket.summary}</p>
        <hr className="border-ticket-rule" />
        <div className="mt-4 grid grid-cols-[399px_352px_1fr_auto]">
          <TicketDetail label="Assigned Response Unit" value={ticket.responseUnit} valueClass="text-body font-bold text-ink-soft">
            {ticket.responder && (
              <span className="text-label font-semibold text-placeholder">{ticket.responder}</span>
            )}
          </TicketDetail>
          <TicketDetail label="Authorities Notified" value={ticket.authoritiesNotified} valueClass="text-body font-bold text-ticket-authorities" />
          <TicketDetail label="Dispatch Update" value={ticket.dispatchUpdate} valueClass="text-body font-bold text-primary" />
          <TicketDetail
            className="items-end text-right"
            label={`Reported By (${ticket.reportedAt})`}
            value={ticket.reportedBy}
            valueClass="text-body font-bold text-ticket-reporter"
          />
        </div>

        {!action && (
          <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-ticket-rule pt-4">
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              className="cursor-pointer rounded-pill border border-outline bg-white px-4 py-1.5 text-subtitle font-bold text-navy hover:bg-surface"
            >
              {expanded ? 'Hide Timeline' : `Report Status Timeline (${timeline.length})`}
            </button>
            <button
              type="button"
              onClick={() => {
                setExpanded(true);
                setFollowUpOpen((prev) => !prev);
              }}
              className="cursor-pointer rounded-pill bg-primary px-4 py-1.5 text-subtitle font-bold text-white hover:brightness-110"
            >
              Add Follow-up
            </button>
            <a
              href="tel:09205550102"
              className="rounded-pill border border-primary/40 bg-white px-4 py-1.5 text-subtitle font-bold text-primary hover:bg-primary/5"
            >
              Call Desk (0920-555-0102)
            </a>
            {evidence.length > 0 && (
              <div className="ml-auto flex flex-wrap items-center gap-2">
                {evidence.map((item) => (
                  <a
                    key={item.attachmentId}
                    href={buildApiAssetUrl(item.downloadUrl)}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-card border border-outline bg-white px-3 py-1 text-caption font-semibold text-primary hover:underline"
                  >
                    {item.fileName}
                  </a>
                ))}
              </div>
            )}
          </div>
        )}

        {actionError && (
          <p role="alert" className="mt-2 text-subtitle font-semibold text-exit">
            {actionError}
          </p>
        )}

        {followUpOpen && (
          <div className="mt-3 flex gap-2">
            <input
              type="text"
              value={followUpMessage}
              onChange={(event) => setFollowUpMessage(freeText().format(event.target.value).slice(0, 500))}
              placeholder="Add follow-up update for barangay dispatchers..."
              className="h-10 flex-1 rounded-search border border-outline bg-white px-4 text-subtitle text-navy outline-none focus:border-primary"
            />
            <button
              type="button"
              onClick={() => void handleFollowUpSubmit()}
              disabled={submittingFollowUp || !followUpMessage.trim()}
              className="cursor-pointer rounded-search bg-navy px-4 text-subtitle font-bold text-white disabled:opacity-50"
            >
              {submittingFollowUp ? 'Sending...' : 'Send'}
            </button>
          </div>
        )}

        {expanded && (
          <div className="mt-4 space-y-3 rounded-card border border-ticket-rule bg-white/70 p-4">
            {timeline.length === 0 ? (
              <p className="text-subtitle text-placeholder">No timeline updates recorded yet.</p>
            ) : (
              <ul className="space-y-2">
                {timeline.map((entry, index) => (
                  <li key={`${entry.createdAt}-${index}`} className="flex items-start justify-between gap-4 border-b border-ticket-rule/50 pb-2 last:border-b-0 last:pb-0">
                    <div>
                      <span className="text-caption font-bold uppercase text-primary">
                        {entry.status} • {entry.eventType.replace(/_/g, ' ')}
                      </span>
                      <p className="text-subtitle font-medium text-navy">{entry.note}</p>
                      <span className="text-caption text-placeholder">By {entry.actor}</span>
                    </div>
                    <span className="shrink-0 text-caption text-placeholder">{formatTimelineDate(entry.createdAt)}</span>
                  </li>
                ))}
              </ul>
            )}

            {isAdmin && (
              <div className="mt-3 grid grid-cols-[160px_1fr_1fr_auto] gap-2 border-t border-ticket-rule pt-3">
                <select
                  aria-label="Update status"
                  value={adminStatus}
                  onChange={(event) => setAdminStatus(event.target.value)}
                  className="h-9 rounded-card border border-outline bg-white px-2 text-subtitle font-semibold text-navy"
                >
                  {ADMIN_STATUS_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={responseUnit}
                  onChange={(event) => setResponseUnit(thingName().format(event.target.value).slice(0, 120))}
                  placeholder="Assigned Response Unit"
                  className="h-9 rounded-card border border-outline bg-white px-3 text-subtitle text-navy"
                />
                <input
                  type="text"
                  value={dispatchUpdate}
                  onChange={(event) => setDispatchUpdate(freeText().format(event.target.value).slice(0, 200))}
                  placeholder="Dispatch Update (e.g. 4 mins away)"
                  className="h-9 rounded-card border border-outline bg-white px-3 text-subtitle text-navy"
                />
                <button
                  type="button"
                  onClick={() => void handleAdminSave()}
                  disabled={savingAdmin}
                  className="cursor-pointer rounded-card bg-primary px-4 text-subtitle font-bold text-white hover:brightness-110 disabled:opacity-50"
                >
                  {savingAdmin ? 'Saving...' : 'Update'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
      {action && (
        <div className="mt-auto flex flex-col gap-3.5 pt-4">
          <hr className="border-ticket-rule" />
          <div className="flex justify-end">{action}</div>
        </div>
      )}
    </article>
  );
}
