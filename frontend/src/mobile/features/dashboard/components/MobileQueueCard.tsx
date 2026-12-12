import { Link } from 'react-router';
import { priorityPillClass } from '../../../../features/queue/priorityStyle';
import type { QueueStatus } from '../../../../types/dashboard';
import { ROUTES } from '../../../../routes';

interface MobileQueueCardProps {
  /** #1 and #2 of the live queue (useQueueStatus), or null when nobody is waiting. */
  status: QueueStatus | null;
  /** True until the queue has loaded once. */
  loading?: boolean;
  /** Where See more leads; the admin view passes its Queue page. */
  queueTo?: string;
}

/** "Now Serving" relief queue card after a typhoon (Figma Card/After Typhoon 1736:15209). See more opens Queue. */
export function MobileQueueCard({ status, loading = false, queueTo = ROUTES.queue }: MobileQueueCardProps) {
  return (
    <section
      aria-label="Relief goods queue"
      aria-live="polite"
      aria-busy={loading}
      className="flex h-mobile-banner flex-col rounded-card bg-white px-5 pt-4.5 pb-6.5 font-display shadow-card"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-black m-type-card-title">NOW SERVING</h2>
        {status && (
          <span className={`rounded-card px-3 py-0.75 text-base leading-[normal] ${priorityPillClass(status.priority)}`}>
            {status.priority}
          </span>
        )}
      </div>
      <p className="mt-2.5 text-xl leading-[normal] text-navy">
        {status ? status.line : loading ? 'Loading…' : 'No one in line yet'}
      </p>
      <p className={`truncate ${status ? 'text-black' : 'text-black/30'} m-type-kpi-value`} title={status?.nowServing}>
        {status ? status.nowServing : '—'}
      </p>
      <span aria-hidden className="mt-2.5 h-0.5 w-full bg-navy" />
      <p className="mt-2.5 text-label leading-[normal] text-queue-muted">Up next</p>
      <p className="truncate text-2xl leading-[normal] text-queue-muted" title={status?.upNext}>
        {status ? status.upNext : '—'}
      </p>
      <Link
        to={queueTo}
        className="m-btn w-full mt-auto bg-navy text-white hover:brightness-125"
      >
        See more
      </Link>
    </section>
  );
}
