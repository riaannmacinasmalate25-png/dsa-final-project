import homeIcon from '../../../../assets/evacuation/home.svg';
import { AmenityIcons } from '../../../../features/evacuation/components/AmenityIcons';
import { CapacityMeter, EvacuationStatusBadge } from '../../../../features/evacuation/components/EvacuationStatusBadge';
import type { ManagedCenter } from '../../../../lib/evacuationCenters';

interface MobileEvacuationCenterItemProps {
  center: ManagedCenter;
  selected: boolean;
  onSelect: () => void;
}

/** Selectable evacuation center row. Tapping it pans the map, like desktop. */
export function MobileEvacuationCenterItem({ center, selected, onSelect }: MobileEvacuationCenterItemProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`flex w-full cursor-pointer gap-3 rounded-xl border px-2 py-2 text-left text-ink-soft transition-colors ${
        selected
          ? 'border-primary/40 bg-primary/10'
          : center.isFull
            ? 'border-danger/25 bg-danger/5 hover:bg-danger/10'
            : 'border-transparent hover:bg-surface'
      }`}
    >
      <img src={homeIcon} alt="" className="mt-0.5 size-8 shrink-0" />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex items-start justify-between gap-2">
          <span className="m-type-row-title font-bold text-ink">{center.name}</span>
          <EvacuationStatusBadge isFull={center.isFull} compact />
        </span>
        <span className="text-mobile-ticket-detail">
          {center.address} · {center.distanceKm.toFixed(center.distanceKm < 1 ? 2 : 1)} km
        </span>
        <span className="text-xs font-medium text-navy">
          Coverage: <span className="font-normal text-ink-soft">{center.coverageArea}</span>
        </span>
        <span className="mt-0.5 w-full">
          <CapacityMeter evacuees={center.evacuees} capacity={center.capacity} isFull={center.isFull} />
        </span>
        <span className="mt-1.5">
          <AmenityIcons amenities={center.amenities} />
        </span>
      </span>
    </button>
  );
}
