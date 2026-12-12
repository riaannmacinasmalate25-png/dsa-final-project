interface StatusBadgeProps {
  isFull: boolean;
  compact?: boolean;
  /** Extra classes, such as a fixed width so Available and Full line up. */
  className?: string;
}

/** Clear Available / Full status pill for evacuation centers. */
export function EvacuationStatusBadge({ isFull, compact = false, className = '' }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border font-bold tracking-wide uppercase ${
        compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-xs'
      } ${
        isFull
          ? 'border-danger/35 bg-danger/15 text-danger'
          : 'border-zone-safe/35 bg-zone-safe/15 text-zone-safe'
      } ${className}`}
    >
      <span
        aria-hidden
        className={`size-1.5 rounded-full ${isFull ? 'bg-danger' : 'bg-zone-safe'}`}
      />
      {isFull ? 'Full' : 'Available'}
    </span>
  );
}

interface CapacityMeterProps {
  evacuees: number;
  capacity: number;
  isFull: boolean;
}

/** Displays evacuee count vs. capacity with a visual occupancy bar. */
export function CapacityMeter({ evacuees, capacity, isFull }: CapacityMeterProps) {
  const pct = capacity > 0 ? Math.min(100, Math.round((evacuees / capacity) * 100)) : 0;

  return (
    <div className="flex w-full flex-col gap-1">
      <div className="flex items-center justify-between text-xs font-medium text-ink-soft tabular-nums">
        <span>
          Evacuees: <strong className="font-bold text-ink">{evacuees}</strong> / {capacity}
        </span>
        <span className={isFull ? 'font-bold text-danger' : 'text-muted'}>{pct}%</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface">
        <div
          className={`h-full rounded-full transition-all ${isFull ? 'bg-danger' : 'bg-zone-safe'}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
