import type { DistributionKey, DistributionShare } from '../../../../data/admin/inventory';

// Same colors as the desktop Stock Distribution.
const COLOR: Record<DistributionKey, string> = {
  food: 'bg-stock-food',
  beverages: 'bg-stock-rescue',
  medicine: 'bg-stock-medicine',
  equipment: 'bg-stock-medical',
  other: 'bg-stock-other',
};

interface MobileStockCardProps {
  categories: readonly DistributionShare[];
}

/** "Stock distribution" card on the mobile Inventory Dashboard: one bar and a two-column legend with shares. */
export function MobileStockCard({ categories }: MobileStockCardProps) {
  const nonZero = categories.filter((category) => (category.percent ?? 0) > 0);

  return (
    <section aria-labelledby="inv-stock-title" className="flex flex-col gap-2.5 rounded-[14px] border border-mobile-tab-border bg-white p-3">
      <div className="flex flex-col gap-0.75">
        <h2 id="inv-stock-title" className="text-inv-ink m-type-card-title">
          Stock distribution
        </h2>
        <p className="text-inv-xs text-mobile-tab-text">Stock levels by category</p>
      </div>
      <div className="flex h-2.25 overflow-hidden rounded-sm bg-inv-page" role="img" aria-label="Stock levels by category">
        {nonZero.map((category) => (
          <span key={category.key} className={COLOR[category.key]} style={{ flexGrow: category.percent }} />
        ))}
      </div>
      <ul className="grid grid-cols-2 gap-x-2 gap-y-1.5">
        {categories.map((category) => (
          <li key={category.key} className="flex items-center gap-1.25 text-inv-2xs">
            <span className={`size-1.75 shrink-0 rounded-full ${COLOR[category.key]}`} />
            <span className="flex-1 font-medium text-mobile-tab-text">{category.label}</span>
            <span className="font-bold text-inv-ink tabular-nums">{category.percent.toFixed(1)}%</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
