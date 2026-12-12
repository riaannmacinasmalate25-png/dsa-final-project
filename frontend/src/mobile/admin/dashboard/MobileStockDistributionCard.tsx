import alertIcon from '../../../assets/admin/dashboard/alert.svg';
import { Card } from '../../../components/Card';
import { LIVE_ACTIVITY, LOW_STOCK_ALERT, STOCK_CATEGORIES, type StockCategoryKey } from '../../../data/admin/dashboard';

const COLOR: Record<StockCategoryKey, string> = {
  food: 'bg-stock-food',
  medical: 'bg-stock-medical',
  rescue: 'bg-stock-rescue',
  other: 'bg-stock-other',
};

const TONE = {
  out: { bg: 'bg-outflow-bg', ink: 'text-outflow-ink' },
  in: { bg: 'bg-inflow-bg', ink: 'text-inflow-ink' },
} as const;

/** Stock distribution on the mobile admin dashboard (Figma Card / Stock distribution 1755:12660). Same data as desktop. */
export function MobileStockDistributionCard() {
  return (
    <Card title="Stock distribution" variant="mobile" bodyClassName="flex flex-col p-4">
      <h3 className="text-ink m-type-section-header">Stock Levels by Category</h3>
      <div className="mt-2.5 flex h-3.5 gap-0.5 overflow-hidden rounded-full" role="img" aria-label="Stock levels by category">
        {STOCK_CATEGORIES.map((category) => (
          <span key={category.key} className={COLOR[category.key]} style={{ flexGrow: category.share }} />
        ))}
      </div>
      <ul className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5">
        {STOCK_CATEGORIES.map((category) => (
          <li key={category.key} className="flex items-center gap-1.5 text-xs font-medium text-legend-ink">
            <span className={`size-2.5 shrink-0 ${COLOR[category.key]}`} />
            {category.label}
          </li>
        ))}
      </ul>

      <h3 className="mt-6 text-ink m-type-section-header">Live Activity</h3>
      <div className="mt-2.5 flex flex-col gap-2.5">
        <div className="flex min-h-16.5 items-center gap-2.5 rounded-card border-[0.5px] border-black/10 bg-alert-bg px-2.5 py-2.5 shadow-chip-sm">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-alert-icon-bg">
            <img src={alertIcon} alt="" className="h-5 w-1" />
          </span>
          <div className="flex min-w-0 flex-col gap-0.5">
            <p className="text-sm font-semibold text-alert-title">{LOW_STOCK_ALERT.title}</p>
            <p className="text-inv-2xs leading-3.25 font-semibold text-alert-body">{LOW_STOCK_ALERT.detail}</p>
          </div>
        </div>
        {LIVE_ACTIVITY.map((activity) => {
          const tone = TONE[activity.direction];
          return (
            <div
              key={activity.id}
              className="flex items-center gap-2.5 rounded-[13px] border border-ink/10 bg-white p-2.5 shadow-chip-sm"
            >
              <span className={`flex size-10 shrink-0 items-center justify-center rounded-control ${tone.bg}`}>
                <img src={activity.icon} alt="" className="h-5.5 w-6 object-contain" />
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-px font-semibold">
                <p className="truncate text-sm text-legend-ink/86">{activity.item}</p>
                <p className="text-inv-2xs text-legend-ink/56">{activity.time}</p>
                <p className="truncate text-inv-2xs text-legend-ink/56">{activity.detail}</p>
              </div>
              <span className={`shrink-0 rounded-[18px] px-2.5 py-1.25 text-inv-sm font-extrabold whitespace-nowrap ${tone.bg} ${tone.ink}`}>
                {activity.change}
              </span>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
