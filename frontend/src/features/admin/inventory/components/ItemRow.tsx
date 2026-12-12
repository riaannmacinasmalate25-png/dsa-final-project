import type { InventoryItem } from '../../../../data/admin/inventory';
import { CategoryPill } from './CategoryPill';
import { StockStatusBadge } from './StockStatusBadge';
import { ITEMS_GRID, ITEMS_GRID_READ_ONLY } from './itemsGrid';

interface ItemRowProps {
  item: InventoryItem & { groupLabel: string; addedAt: string; containers?: string };
  /** Opens the Edit Item popup for this row. */
  /** Left out on the Mayor's read-only Items page. */
  onEdit?: () => void;
}

/**
 * One inventory item card (Figma 2370:6281): name, SKU and time added, category, stock, status,
 * expiration date and Edit Details.
 */
export function ItemRow({ item, onEdit }: ItemRowProps) {
  return (
    <article className={`${onEdit ? ITEMS_GRID : ITEMS_GRID_READ_ONLY} h-30.5 rounded-card border-[0.5px] border-black/22 bg-white shadow-control`}>
      <div className="flex flex-col text-navy">
        <p className="text-card-title font-normal">{item.name}</p>
        <p className="type-caption tabular-nums">{item.sku}</p>
        {item.addedAt && <p className="type-caption tabular-nums">Time Added: {item.addedAt}</p>}
      </div>
      <div className="flex justify-center">
        <CategoryPill label={item.groupLabel} />
      </div>
      <div className="flex flex-col items-center text-center">
        <p className="flex items-baseline gap-1">
          <span className="font-heading text-card-title text-black/78 tabular-nums">{item.quantity}</span>
          <span className="type-caption text-black/67">{item.unit}</span>
        </p>
        {item.containers && <span className="type-caption text-black/67 tabular-nums">= {item.containers}</span>}
      </div>
      <div className="flex justify-center">
        <StockStatusBadge status={item.status} uniform />
      </div>
      <div className="flex flex-col items-center text-center">
        <span className="type-kpi-label font-semibold text-black/70">EXPIRATION DATE</span>
        <span className="type-row-title font-semibold text-black/78 tabular-nums">{item.expiration}</span>
      </div>
      {onEdit && (
        <button
          type="button"
          onClick={onEdit}
          className="flex cursor-pointer items-center gap-1.5 justify-self-end type-button font-bold text-primary hover:underline"
        >
          Edit Details
          <span aria-hidden className="text-page-title leading-none font-normal">
            &gt;
          </span>
        </button>
      )}
    </article>
  );
}
