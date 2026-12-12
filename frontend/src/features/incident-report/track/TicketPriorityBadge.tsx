import type { TicketPriority } from '../../../types/dashboard';
import { TICKET_PRIORITY_TONES } from './ticketTones';

export function TicketPriorityBadge({ priority }: { priority: TicketPriority }) {
  const { label, tone } = TICKET_PRIORITY_TONES[priority] ?? TICKET_PRIORITY_TONES.medium;
  return (
    <span
      className={`flex h-9.75 shrink-0 items-center rounded-search border bg-ticket-badge px-4 font-heading text-button font-bold whitespace-nowrap ${tone}`}
    >
      {label}
    </span>
  );
}
