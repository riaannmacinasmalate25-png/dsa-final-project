import { priorityPillClass } from '../../../../features/queue/priorityStyle';
import type { QueueStatus } from '../../../../types/dashboard';

interface MobileNowServingCardProps {
  /** #1 and #2 of the live queue (toQueueStatus), or null when nobody is waiting. */
  status: QueueStatus | null;
  /** True until the queue has loaded once. */
  loading?: boolean;
}

/** "NOW SERVING" card (Figma 1110:5032). Follows the live queue like desktop: #1 is served, #2 is up next. */
export function MobileNowServingCard({ status, loading = false }: MobileNowServingCardProps) {
  return (
    <section
      aria-label="Now serving"
      aria-live="polite"
      aria-busy={loading}
      className="relative h-mobile-queue-serving rounded-mobile-queue bg-white font-display shadow-mobile-serving"
    >
      <span aria-hidden className="absolute top-7 left-4.75 size-1.5 rounded-full bg-mobile-live" />
      <h2 className="absolute top-5.5 left-8 text-black m-type-section-header">NOW SERVING</h2>
      {status ? (
        <>
          <p
            className="absolute top-11 right-30 left-4.5 truncate text-black m-type-kpi-value"
            title={status.nowServing}
          >
            {status.nowServing}
          </p>
          <span
            className={`absolute top-11.75 right-6.25 flex h-7.25 w-22.25 items-center justify-center rounded-[11px] text-mobile-small ${priorityPillClass(status.priority)}`}
          >
            {status.priority}
          </span>
        </>
      ) : (
        <p className="absolute top-11 left-4.5 text-black/30 m-type-kpi-value">—</p>
      )}
      <span className="absolute top-31.5 left-6.25 text-mobile-sponsor-name leading-[normal] text-navy">
        {status ? status.line : loading ? 'Loading…' : 'No one in line yet'}
      </span>
      <span className="absolute right-2.25 bottom-4.75 flex max-w-[55%] flex-col items-end leading-[normal]">
        <span className="text-mobile-body text-mobile-up-next">Up next</span>
        <span className="max-w-full truncate text-mobile-sponsor-name text-mobile-up-next-ink" title={status?.upNext}>
          {status ? status.upNext : '—'}
        </span>
      </span>
    </section>
  );
}
