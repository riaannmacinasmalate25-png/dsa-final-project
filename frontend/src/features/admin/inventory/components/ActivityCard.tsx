import type { StockActivity } from '../../../../data/admin/dashboard';

const TONE = {
  out: { bg: 'bg-outflow-bg', ink: 'text-outflow-ink' },
  in: { bg: 'bg-inflow-bg', ink: 'text-inflow-ink' },
} as const;

const SIZE = {
  /** Live Activity grid on the Inventory overview. */
  overview: { card: 'h-27.75 pl-7.25', meta: 'text-caption', item: 'text-body', pill: 'top-5.5 h-7.75 text-body' },
  /** Inventory Logs tab. */
  log: { card: 'h-29 pl-8.5', meta: 'text-caption', item: 'text-button', pill: 'top-6.25 h-7.25 text-subtitle' },
} as const;

interface ActivityCardProps {
  activity: StockActivity;
  size?: keyof typeof SIZE;
}

/** Recent stock movement card on the Inventory overview: time, item, detail and the change pill. */
export function ActivityCard({ activity, size = 'overview' }: ActivityCardProps) {
  const tone = TONE[activity.direction];
  const look = SIZE[size];
  return (
    <article className={`relative flex items-center gap-3 rounded-request border-[0.5px] border-black/22 bg-white shadow-control ${look.card}`}>
      <span className={`flex size-14.25 shrink-0 items-center justify-center rounded-control ${tone.bg}`}>
        <img src={activity.icon} alt="" className="h-9 w-10" />
      </span>
      <div className="flex min-w-0 flex-col gap-0.5">
        <p className={`${look.meta} leading-tight font-semibold text-legend-ink/56`}>{activity.time}
          {activity.performedBy && ` · by ${activity.performedBy}`}
        </p>
        <p className={`${look.item} leading-tight font-semibold text-legend-ink/86`}>{activity.item}</p>
        <p className={`${look.meta} leading-tight font-semibold text-legend-ink/56`}>{activity.detail}</p>
      </div>
      <span
        className={`absolute right-3.5 flex items-center rounded-aid px-3 font-bold ${look.pill} ${tone.bg} ${tone.ink}`}
      >
        {activity.change}
      </span>
    </article>
  );
}
