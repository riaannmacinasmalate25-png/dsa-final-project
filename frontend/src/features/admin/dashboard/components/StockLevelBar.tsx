import type { DistributionKey, DistributionShare } from '../../../../data/admin/inventory';

// Same colors as the Inventory Dashboard's Stock Distribution card.
const STOCK_COLOR: Record<DistributionKey, string> = {
  food: 'bg-stock-food',
  beverages: 'bg-stock-rescue',
  medicine: 'bg-stock-medicine',
  equipment: 'bg-stock-medical',
  other: 'bg-stock-other',
};

interface StockLevelBarProps {
  categories: readonly DistributionShare[];
}

/**
 * Stacked bar of stock per category with its legend underneath.
 * Bar segments are sized by units on hand.
 */
export function StockLevelBar({ categories }: StockLevelBarProps) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex h-5.25 gap-0.5 overflow-hidden rounded-full" role="img" aria-label="Stock levels by category">
        {categories.map((category) => (
          <span key={category.key} className={STOCK_COLOR[category.key]} style={{ flexGrow: category.share }} />
        ))}
      </div>
      {/* Legend in one row; live shares can be 0, so labels are not sized by their segment. */}
      <ul className="flex flex-wrap gap-x-4 gap-y-1">
        {categories.map((category) => (
          <li
            key={category.key}
            className="flex items-center gap-1.5 text-body font-medium whitespace-nowrap text-legend-ink"
          >
            <span className={`size-2.75 shrink-0 ${STOCK_COLOR[category.key]}`} />
            {category.label} <span className="text-legend-ink/60">{category.percent.toFixed(1)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
