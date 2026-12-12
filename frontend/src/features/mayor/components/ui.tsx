import type { ButtonHTMLAttributes, ReactNode } from 'react';
import type { DispatchStage, StockLevel } from '../../../data/mayor/dashboard';

/*
 * Building blocks from "Mayor Dashboard / Components" (Figma 283:2835): Status Pill, Category Tag,
 * Pill Button, Secondary Button, plus the white card, stat tile and note used across the page and pop-ups.
 */

export type PillTone = StockLevel | DispatchStage | 'deployed';

const PILL: Record<PillTone, { bg: string; ink: string; dot: string; label: string }> = {
  'in-stock': { bg: 'bg-mayor-in', ink: 'text-mayor-in-ink', dot: 'bg-mayor-covered', label: 'In Stock' },
  'low-stock': { bg: 'bg-mayor-low', ink: 'text-mayor-low-ink', dot: 'bg-mayor-low-dot', label: 'Low Stock' },
  'no-stock': { bg: 'bg-mayor-none', ink: 'text-mayor-none-ink', dot: 'bg-mayor-critical', label: 'No Stock' },
  deployed: { bg: 'bg-mayor-deployed', ink: 'text-mayor-deployed-ink', dot: 'bg-mayor-deployed-ink', label: 'Deployed' },
  packed: { bg: 'bg-mayor-packed', ink: 'text-mayor-meta', dot: 'bg-mayor-pending', label: 'Packed' },
  loaded: { bg: 'bg-mayor-transit', ink: 'text-primary', dot: 'bg-primary', label: 'In transit' },
  'in-transit': { bg: 'bg-mayor-transit', ink: 'text-primary', dot: 'bg-primary', label: 'In transit' },
  delivered: { bg: 'bg-mayor-in', ink: 'text-mayor-in-ink', dot: 'bg-mayor-covered', label: 'Delivered' },
};

/** Status Pill (Figma 283:2836–2856): 8px dot and a 13px bold label on a tinted pill. */
export function StatusPill({ tone, label }: { tone: PillTone; label?: string }) {
  const look = PILL[tone];
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-tab px-3 py-1.5 font-heading text-label font-bold whitespace-nowrap ${look.bg} ${look.ink}`}>
      <span aria-hidden className={`size-2 rounded-full ${look.dot}`} />
      {label ?? look.label}
    </span>
  );
}

/** Category Tag (Figma 283:2858), one fixed width so every category box lines up. */
export function CategoryTag({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex w-32.5 shrink-0 justify-center rounded-card bg-navy px-3 py-2 text-center font-heading text-subtitle font-semibold whitespace-nowrap text-white">
      {children}
    </span>
  );
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { tone?: 'navy' | 'danger' };

const BUTTON = 'inline-flex h-control-compact shrink-0 cursor-pointer items-center justify-center rounded-feature px-5 font-heading text-body font-semibold whitespace-nowrap transition disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

/** Pill Button (Figma 283:2860): navy, or red for Recall. */
export function PillButton({ tone = 'navy', className = '', type = 'button', ...props }: ButtonProps) {
  const color = tone === 'danger' ? 'bg-mayor-critical hover:brightness-110' : 'bg-navy hover:bg-navy/90';
  return <button type={type} className={`${BUTTON} text-white ${color} ${className}`} {...props} />;
}

/** Secondary Button (Figma 297:3164): white with a 1.5px navy (or red) outline. */
export function SecondaryButton({ tone = 'navy', className = '', type = 'button', ...props }: ButtonProps) {
  const color =
    tone === 'danger'
      ? 'border-mayor-critical text-mayor-critical hover:bg-mayor-danger-note'
      : 'border-navy text-navy hover:bg-mayor-close';
  return <button type={type} className={`${BUTTON} border-[1.5px] bg-white ${color} ${className}`} {...props} />;
}

/** White section card with the 20/24/24 padding and raised shadow of the dashboard sections. */
export function SectionCard({ className = '', children, label }: { className?: string; children: ReactNode; label: string }) {
  return (
    <section
      aria-label={label}
      className={`flex flex-col gap-4 rounded-card border border-surface bg-white px-section pt-card pb-section shadow-raised ${className}`}
    >
      {children}
    </section>
  );
}

/** Section title and subtitle ("WHAT'S LACKING IN THE INVENTORY" / its note), with an optional action. */
export function SectionHeader({ title, subtitle, action }: { title: string; subtitle?: ReactNode; action?: ReactNode }) {
  return (
    <header className="flex items-center gap-3">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h2 className="font-heading text-card-title font-bold text-mayor-title uppercase">{title}</h2>
        {subtitle && <p className="font-heading text-subtitle font-medium text-mayor-subtitle">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}

/** Grey stat tile used in the pop-ups (Item, To, Team, On hand, …). */
export function StatTile({ label, value, valueClass = 'text-navy' }: { label: string; value: ReactNode; valueClass?: string }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-0.5 rounded-card bg-mayor-tile px-3.5 py-2.5">
      <p className="font-heading text-caption font-semibold text-muted">{label}</p>
      <p className={`truncate font-heading text-card-title font-bold ${valueClass}`}>{value}</p>
    </div>
  );
}

/** Progress track with a colored fill (coverage, served). The fill keeps a short stub at 0% so its color still shows. */
export function ProgressBar({
  percent,
  fill,
  height = 'h-2.5',
  label,
  stub = false,
}: {
  percent: number;
  fill: string;
  height?: string;
  label: string;
  stub?: boolean;
}) {
  const width = Math.max(0, Math.min(100, percent));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(width)}
      className={`relative w-full overflow-hidden rounded-[6px] bg-mayor-track ${height}`}
    >
      <div className={`absolute inset-y-0 left-0 rounded-[6px] ${fill} ${stub ? 'min-w-7.5' : ''}`} style={{ width: `${width}%` }} />
    </div>
  );
}

/** Amber, red or blue-grey note box in the pop-ups. */
export function Note({ tone = 'amber', children }: { tone?: 'amber' | 'red' | 'info'; children: ReactNode }) {
  const look =
    tone === 'red' ? 'bg-mayor-danger-note text-mayor-none-ink' : tone === 'info' ? 'bg-mayor-close text-mayor-meta' : 'bg-mayor-note text-mayor-note-ink';
  return <p className={`w-full rounded-card px-3.5 py-3 font-heading text-label font-semibold ${look}`}>{children}</p>;
}
