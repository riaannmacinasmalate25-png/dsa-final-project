import type { ManagedCenter } from '../../../lib/evacuationCenters';
import { EvacuationStatusBadge } from '../../evacuation/components/EvacuationStatusBadge';

interface NearestEvacuationRowProps {
  center: ManagedCenter;
  /** Inset shadow of the list item (desktop and mobile differ slightly). */
  className?: string;
}

/**
 * One center in the Nearest Evacuation card, shared by the desktop and mobile dashboards.
 * Left: distance, vertically centered. Right: name with its Available/Full status beside it,
 * then the coverage area and occupancy.
 */
export function NearestEvacuationRow({ center, className = '' }: NearestEvacuationRowProps) {
  return (
    <li
      className={`flex min-w-0 items-center gap-3 rounded-tile border border-black/4 bg-surface px-row-x py-3 ${className}`}
    >
      <span className="flex w-15 shrink-0 flex-col items-center justify-center self-stretch border-r border-black/8 pr-3 text-primary tabular-nums">
        <span className="font-heading text-xl leading-none font-bold">{center.distanceKm}</span>
        <span className="mt-1 type-caption font-medium whitespace-nowrap">km</span>
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex items-start justify-between gap-2">
          <span className="min-w-0 flex-1 font-heading text-sm leading-snug font-bold text-ink max-md:m-type-row-title max-md:font-bold">{center.name}</span>
          <EvacuationStatusBadge isFull={center.isFull} compact className="w-24 shrink-0 justify-center" />
        </span>
        <span className="truncate type-caption text-muted">{center.coverageArea}</span>
        <span className="type-caption text-muted tabular-nums">
          <span className={`font-bold ${center.isFull ? 'text-danger' : 'text-ink'}`}>
            {center.evacuees} / {center.capacity}
          </span>{' '}
          evacuees
        </span>
      </span>
    </li>
  );
}
