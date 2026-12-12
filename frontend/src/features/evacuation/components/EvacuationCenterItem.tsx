import courtIcon from '../../../assets/evacuation/court.svg';
import homeIcon from '../../../assets/evacuation/home.svg';
import schoolIcon from '../../../assets/evacuation/school.svg';
import { useCenterPlans } from '../../../lib/evacuationCenters';
import type { EvacuationCenter } from '../../../types/dashboard';
import type { CenterKind } from '../../../types/evacuation';
import { CAPACITY_STYLES, capacityStatus } from '../capacityStatus';
import { AmenityIcons } from './AmenityIcons';
import { CapacityBar } from './CapacityBar';

const KIND_ICONS: Record<CenterKind, string> = { court: courtIcon, hall: homeIcon, school: schoolIcon };

interface EvacuationCenterItemProps {
  center: EvacuationCenter;
  selected: boolean;
  onSelect: () => void;
}

/** Selectable evacuation center row with capacity and planning details (Figma 2245:10400). */
export function EvacuationCenterItem({ center, selected, onSelect }: EvacuationCenterItemProps) {
  const plan = useCenterPlans()[center.id];
  const status = plan ? capacityStatus(plan) : null;
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`grid w-full cursor-pointer grid-cols-[2rem_minmax(0,1fr)] gap-x-4 gap-y-3 rounded-xl px-row-x py-row-y text-left text-ink-soft transition-colors ${
        selected ? 'bg-primary/10' : 'hover:bg-surface'
      }`}
    >
      {/* Level 1: icon, name and status, then the address and distance. */}
      <span className="flex size-8 items-start justify-center pt-0.5">
        <img src={KIND_ICONS[plan?.kind ?? 'hall']} alt="" className="max-h-8 max-w-8" />
      </span>
      <span className="flex min-w-0 flex-col gap-1">
        <span className="flex items-start justify-between gap-3">
          <span className="font-heading text-body leading-snug font-bold text-ink">{center.name}</span>
          {status && (
            <span
              className={`mt-0.5 shrink-0 rounded-pill px-2 py-0.5 text-caption font-bold whitespace-nowrap ${CAPACITY_STYLES[status.level].pill} ${CAPACITY_STYLES[status.level].ink}`}
            >
              {status.label}
            </span>
          )}
        </span>
        <span className="type-caption text-muted tabular-nums">
          {center.address} · {center.distanceKm.toFixed(center.distanceKm < 1 ? 2 : 1)} km
        </span>
      </span>

      {/* Level 2: capacity, planning details and facilities, aligned under the name. */}
      <span className="col-start-2 flex min-w-0 flex-col gap-3">
        {plan && (
          <>
            <CapacityBar plan={plan} />
            <dl className="flex flex-col gap-1.5 type-caption">
              <div>
                <dt className="font-medium text-ink">Coverage</dt>
                <dd className="text-muted">{plan.coverage}</dd>
              </div>
              <div>
                <dt className="font-medium text-ink">Planning area</dt>
                <dd className="text-muted">{plan.planningArea}</dd>
              </div>
            </dl>
          </>
        )}
        <AmenityIcons amenities={center.amenities} />
      </span>
    </button>
  );
}
