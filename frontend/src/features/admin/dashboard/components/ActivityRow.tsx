import type { StockActivity } from '../../../../data/admin/dashboard';

const TONE = {
  out: { bg: 'bg-outflow-bg', ink: 'text-outflow-ink' },
  in: { bg: 'bg-inflow-bg', ink: 'text-inflow-ink' },
} as const;

interface ActivityRowProps {
  activity: StockActivity;
}

/** One stock movement in Live Activity: item, time, where it went or came from, and the change. */
export function ActivityRow({ activity }: ActivityRowProps) {
  const tone = TONE[activity.direction];
  return (
    <div className="flex h-18 items-center gap-3 rounded-request border border-activity-border bg-white pr-4.75 pl-3 shadow-chip-sm">
      <span className={`flex size-12.5 shrink-0 items-center justify-center rounded-control ${tone.bg}`}>
        <img src={activity.icon} alt="" className="h-8 w-8.75" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <p className="text-card-title leading-tight font-semibold text-legend-ink/86">{activity.item}</p>
        <p className="text-subtitle leading-4 font-semibold text-legend-ink/56">{activity.time}
          {activity.performedBy && ` · by ${activity.performedBy}`}
        </p>
        <p className="text-subtitle leading-4 font-semibold text-legend-ink/56">{activity.detail}</p>
      </div>
      <span
        className={`flex h-10.25 w-30.25 shrink-0 items-center justify-center rounded-aid text-card-title font-bold ${tone.bg} ${tone.ink}`}
      >
        {activity.change}
      </span>
    </div>
  );
}
