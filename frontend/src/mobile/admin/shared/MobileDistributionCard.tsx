import type { ReactNode } from 'react';
import { MobileStatusBadge, type StatusTone } from './MobileStatusBadge';

export interface CardAction {
  label: string;
  onClick: () => void;
  /** primary: filled navy. secondary: outlined. danger: outlined red. */
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
}

export interface CardDetail {
  label: string;
  value: ReactNode;
}

interface MobileDistributionCardProps {
  /** Queue number, batch or household name. */
  title: string;
  /** Small chip before the title, e.g. the queue number (Q01). */
  leading?: ReactNode;
  /** Status pill on the title line. */
  status?: { label: string; tone: StatusTone };
  /** Grey line under the title: reference number, representative, batch and schedule. */
  caption?: string;
  /** "24 items", "3 bundles". Shown as the first detail. */
  itemCount?: string;
  /** Barangay or purok the goods go to. */
  destination?: string;
  /** Submitted, scheduled or dispatched time, already formatted. */
  timestamp?: string;
  /** Extra label and value rows, aligned under the title. */
  details?: readonly CardDetail[];
  /** Free content under the caption, aligned with the title (e.g. the assigned package). */
  children?: ReactNode;
  /** Right-hand column: stacked pills and one compact action. */
  aside?: ReactNode;
  /** Inline actions along the bottom, 38px tall, side by side. */
  actions?: readonly CardAction[];
  /** Highlights the card, e.g. the household now being served. */
  highlighted?: boolean;
  /** Makes the title tappable (opens details). Actions still work on their own. */
  onOpen?: () => void;
}

const ACTION_STYLE: Record<NonNullable<CardAction['variant']>, string> = {
  primary: 'bg-navy text-white hover:brightness-125',
  secondary: 'border border-ink bg-white text-ink hover:bg-card',
  danger: 'border border-ticket-rejected-ink bg-white text-ticket-rejected-ink hover:bg-ticket-rejected',
};

/**
 * Queue or distribution card: the name and status pill share one line, a grey caption sits below, and the details
 * line up under the name. With `aside`, a right-hand column holds stacked pills and an action. 16px padding, 12px
 * corners. Every number and date is tabular.
 */
export function MobileDistributionCard({
  title,
  leading,
  status,
  caption,
  itemCount,
  destination,
  timestamp,
  details = [],
  children,
  aside,
  actions = [],
  highlighted = false,
  onOpen,
}: MobileDistributionCardProps) {
  const rows: CardDetail[] = [
    ...(itemCount ? [{ label: 'Items', value: itemCount }] : []),
    ...(destination ? [{ label: 'Barangay', value: destination }] : []),
    ...(timestamp ? [{ label: 'Time', value: timestamp }] : []),
    ...details,
  ];

  return (
    <article className={`m-card rounded-xl border bg-white ${highlighted ? 'border-primary shadow-raised' : 'border-catalog-border'}`}>
      <div className="flex gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-2">
            {leading}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                {onOpen ? (
                  <button type="button" onClick={onOpen} className="min-w-0 flex-1 cursor-pointer truncate text-left text-ink m-type-card-title">
                    {title}
                  </button>
                ) : (
                  <h3 className="min-w-0 flex-1 truncate text-ink m-type-card-title">{title}</h3>
                )}
                {status && <MobileStatusBadge label={status.label} tone={status.tone} />}
              </div>
              {caption && <p className="mt-0.5 text-muted tabular-nums break-words m-type-caption">{caption}</p>}
            </div>
          </div>

          {children && <div className="mt-3">{children}</div>}

          {rows.length > 0 && (
            <dl className="mt-3 flex flex-col gap-1.5">
              {rows.map((row) => (
                <div key={row.label} className="flex items-baseline gap-3 m-type-label">
                  <dt className="w-20 shrink-0 text-muted">{row.label}</dt>
                  <dd className="min-w-0 flex-1 text-ink tabular-nums">{row.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>

        {aside && <div className="flex shrink-0 flex-col items-stretch justify-between gap-1.5">{aside}</div>}
      </div>

      {actions.length > 0 && (
        <div className="m-btn-pair mt-4">
          {actions.map((action) => (
            <button
              key={action.label}
              type="button"
              disabled={action.disabled}
              onClick={action.onClick}
              className={`m-btn-compact cursor-pointer transition disabled:cursor-not-allowed disabled:opacity-50 ${ACTION_STYLE[action.variant ?? 'secondary']}`}
            >
              <span className="m-btn-label">{action.label}</span>
            </button>
          ))}
        </div>
      )}
    </article>
  );
}
