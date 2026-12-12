import { PRIORITY_META, priorityCardTitle, type SubCategory } from '../../../../data/incidentTriage';
import type { IncidentPriority } from '../../../../features/incident-report/types';

/** Same border and heading colours as the desktop card (Figma: <CATEGORY> AUTO-ASSIGNED PRIORITY LEVEL). */
const TONES: Record<IncidentPriority, { border: string; title: string }> = {
  critical: { border: 'border-priority-critical', title: 'text-priority-critical' },
  high: { border: 'border-warning', title: 'text-warning' },
  medium: { border: 'border-primary', title: 'text-navy' },
  low: { border: 'border-success', title: 'text-success-deep' },
};

/** "AUTO-ASSIGNED PRIORITY LEVEL" card on mobile step 02 (Figma 2626:12056). */
export function MobileAutoPriorityCard({ item }: { item: SubCategory }) {
  const tone = TONES[item.priority];
  return (
    <section
      aria-live="polite"
      aria-label="Auto-assigned priority level"
      className={`flex flex-col gap-1.5 rounded-search border bg-card px-5 pt-3 pb-2.5 ${tone.border}`}
    >
      <p className="text-mobile-priority font-extrabold text-navy">AUTO-ASSIGNED PRIORITY LEVEL</p>
      <p className={`text-lg leading-tight font-black ${tone.title}`}>{priorityCardTitle(item)}</p>
      <p className="text-mobile-priority font-medium text-placeholder">Basis: {item.basis}</p>
      <span className="mt-1 flex h-6.25 items-center gap-1.5 self-end rounded-pill bg-ink-soft px-3 text-xs font-extrabold text-white">
        <span className="size-2 rounded-full bg-success" />
        {PRIORITY_META[item.priority].sla}
      </span>
    </section>
  );
}
