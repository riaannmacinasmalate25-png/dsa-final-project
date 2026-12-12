import coastalDot from '../../../assets/evacuation/zone-coastal.svg';
import inlandDot from '../../../assets/evacuation/zone-inland.svg';
import { PLANNING_ZONES } from '../../../data/evacuation';
import type { PlanningZoneId } from '../../../types/evacuation';

const ZONE_DOTS: Record<PlanningZoneId, string> = { coastal: coastalDot, inland: inlandDot };

/** "Planning Areas & Zones" key in the map's bottom-left corner (Figma 2245:10403). */
export function PlanningZonesLegend() {
  return (
    <div className="absolute bottom-3.5 left-5 z-500 w-max max-w-80 rounded-card border border-ink-soft/50 bg-panel-grey px-3 pt-1.5 pb-3 text-black">
      <p className="type-label text-ink">Planning areas &amp; zones</p>
      <ul className="mt-2.5 flex flex-col gap-2">
        {PLANNING_ZONES.map((zone) => (
          <li key={zone.id} className="flex items-center gap-1.25 type-caption">
            <img src={ZONE_DOTS[zone.id]} alt="" className="size-3" />
            {zone.name}
          </li>
        ))}
      </ul>
    </div>
  );
}
