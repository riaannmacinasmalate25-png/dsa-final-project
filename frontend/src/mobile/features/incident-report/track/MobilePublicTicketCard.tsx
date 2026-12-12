import { TICKET_PRIORITY_TONES, TICKET_STATUS_META } from '../../../../features/incident-report/track/ticketTones';
import type { IncidentTicket } from '../../../../types/dashboard';
import { MobileTicketExtras } from './MobileTicketCard';

function Detail({ label, value, valueClass, subtext }: { label: string; value: string; valueClass: string; subtext?: string }) {
  return (
    <div className="flex flex-col">
      <span className="text-sm font-medium text-placeholder">{label}</span>
      <span className={`text-mobile-field ${valueClass}`}>{value}</span>
      {subtext && <span className="text-mobile-priority font-semibold text-placeholder">{subtext}</span>}
    </div>
  );
}

/**
 * Ticket on public mobile Track Status (Figma 2637:18602): ID with status pill, place with outlined
 * priority badge, category chip, summary and dispatch details. Same status and priority labels as desktop.
 */
export function MobilePublicTicketCard({ ticket, onUpdated }: { ticket: IncidentTicket; onUpdated?: () => void }) {
  const status = TICKET_STATUS_META[ticket.status] ?? TICKET_STATUS_META.pending;
  const priority = TICKET_PRIORITY_TONES[ticket.priority] ?? TICKET_PRIORITY_TONES.medium;

  return (
    <article
      aria-labelledby={`mobile-public-ticket-${ticket.id}`}
      className="flex flex-col rounded-mobile-report bg-card px-3.5 pt-4 pb-5 shadow-raised"
    >
      <div className="flex items-start justify-between gap-2">
        <h2
          id={`mobile-public-ticket-${ticket.id}`}
          className="min-w-0 font-heading text-mobile-ticket-id font-black break-words text-ink-soft"
        >
          {ticket.id}
        </h2>
        <span
          className={`flex h-8.5 shrink-0 items-center gap-1.5 rounded-[19px] px-3 text-sm font-semibold whitespace-nowrap ${status.pill}`}
        >
          <span className={`size-2.5 shrink-0 rounded-full ${status.dot}`} />
          {status.label}
        </span>
      </div>
      <div className="mt-1.5 flex items-start justify-between gap-2">
        <p className="min-w-0 font-heading text-mobile-field-label font-bold text-navy">{ticket.location}</p>
        <span
          className={`flex h-8.5 shrink-0 items-center rounded-search border bg-ticket-badge px-3 font-heading text-mobile-field-label font-black whitespace-nowrap ${priority.tone}`}
        >
          {priority.label}
        </span>
      </div>
      {ticket.weatherSummary && (
        <p className="mt-1.5 w-fit max-w-full rounded-search bg-surface px-2.5 py-0.5 text-2xs font-semibold break-words text-primary">
          Weather Linked: {ticket.weatherSummary}
        </p>
      )}
      <p className="mt-2.5 w-fit max-w-full rounded-search border border-ticket-control-border bg-ticket-control px-3 py-2 font-heading text-sm leading-tight font-black text-navy">
        {ticket.category}
      </p>
      <hr className="mt-2.5 border-ticket-rule" />
      <p className="mt-2 px-0.5 text-xs text-ticket-ink">{ticket.summary}</p>
      <hr className="mt-2.5 border-ticket-rule" />
      <div className="mt-2.5 flex flex-col gap-2.5 px-0.5">
        <Detail
          label="Assigned Response Unit"
          value={ticket.responseUnit}
          valueClass="font-extrabold text-ink-soft"
          subtext={ticket.responder}
        />
        <Detail label="Authorities Notified" value={ticket.authoritiesNotified} valueClass="font-bold text-ticket-authorities" />
        <Detail label="Dispatch Update" value={ticket.dispatchUpdate} valueClass="font-bold text-primary" />
        <Detail label={`Reported By (${ticket.reportedAt})`} value={ticket.reportedBy} valueClass="font-bold text-black" />
      </div>
      <MobileTicketExtras ticket={ticket} onUpdated={onUpdated} />
    </article>
  );
}
