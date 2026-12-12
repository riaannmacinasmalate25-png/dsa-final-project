import type { StockActivity } from '../../../../data/admin/dashboard';

const TONE = {
  out: { tile: 'bg-inv-low', pill: 'bg-inv-low text-inv-low-ink' },
  in: { tile: 'bg-inv-in', pill: 'bg-inv-in text-inv-in-ink' },
} as const;

/** One stock movement on the mobile Inventory Dashboard and Logs (Figma "Family Food Pack log"). */
export function MobileLogCard({ activity }: { activity: StockActivity }) {
  const tone = TONE[activity.direction];
  return (
    <article className="flex items-start gap-2 rounded-[14px] border border-mobile-tab-border bg-white p-3">
      <span className={`flex size-7.25 shrink-0 items-center justify-center rounded-lg ${tone.tile}`}>
        <img src={activity.icon} alt="" className="h-4 w-4.25 object-contain" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.75">
        <p className="text-inv-2xs font-medium text-mobile-tab-text">{activity.time}
          {activity.performedBy && ` · by ${activity.performedBy}`}
        </p>
        <p className="text-inv-base font-bold text-inv-ink">{activity.item}</p>
        <p className="text-inv-xs text-mobile-tab-text">{activity.detail}</p>
      </div>
      <span className={`shrink-0 rounded-full px-2 py-1 whitespace-nowrap ${tone.pill} m-type-pill`}>{activity.change}</span>
    </article>
  );
}
