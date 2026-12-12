import type { TicketStatus } from '../../../types/dashboard';
import { TICKET_STATUS_META } from './ticketTones';

/** Rounded status pill with a coloured dot. */
export function TicketStatusPill({ status }: { status: TicketStatus }) {
  const tone = TICKET_STATUS_META[status] ?? TICKET_STATUS_META.pending;
  return (
    <span
      className={`flex h-9 min-w-42.5 shrink-0 items-center justify-center gap-2 rounded-pill px-4 text-button font-semibold whitespace-nowrap ${tone.pill}`}
    >
      <span className={`size-3.75 shrink-0 rounded-full ${tone.dot}`} />
      {tone.label}
    </span>
  );
}
