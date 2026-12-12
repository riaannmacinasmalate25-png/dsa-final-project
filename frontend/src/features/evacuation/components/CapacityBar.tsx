import type { CenterPlan } from '../../../types/evacuation';
import { CAPACITY_STYLES, capacityStatus } from '../capacityStatus';

interface CapacityBarProps {
  plan: CenterPlan;
}

/** Evacuee count, occupancy bar and percent for one center (Figma 2206:7187). */
export function CapacityBar({ plan }: CapacityBarProps) {
  const { percent, level } = capacityStatus(plan);
  return (
    <div className="flex flex-col gap-1.5">
      <span className="flex items-baseline justify-between gap-3 type-caption tabular-nums">
        <span>
          <span className="font-bold text-ink">
            {plan.evacuees} / {plan.capacity}
          </span>{' '}
          evacuees · {plan.families} families
        </span>
        <span className="font-bold text-ink">{percent}%</span>
      </span>
      <span
        role="progressbar"
        aria-valuenow={Math.min(percent, 100)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Occupancy"
        className="h-1.5 w-full overflow-hidden rounded-full bg-capacity-track"
      >
        <span
          className={`block h-full rounded-full ${CAPACITY_STYLES[level].bar}`}
          style={{ width: `${Math.min(percent, 100)}%` }}
        />
      </span>
    </div>
  );
}
