import chevronIcon from '../../../../assets/admin/inventory/chevron-link.svg';
import type { InventoryItem } from '../../../../data/admin/inventory';
import { MobileInvBadge } from './MobileInvBadge';

interface MobileItemCardProps {
  /** groupLabel: the main category (Food, Equipment, ...) from the backend item. */
  item: InventoryItem & { groupLabel: string };
  /** Left out in the Mayor view, which has no Edit Details. */
  onEdit?: () => void;
}

/** One item on the mobile Items tab (Figma "Canned Goods" card, 1733:18187). Edit Details opens Edit item. */
export function MobileItemCard({ item, onEdit }: MobileItemCardProps) {
  const category = item.groupLabel;
  return (
    <article aria-label={item.name} className="flex flex-col gap-2.25 rounded-[14px] border border-mobile-tab-border bg-white p-3">
      <div className="flex items-start gap-1.5">
        <div className="flex min-w-0 flex-1 flex-col gap-0.75">
          <h3 className="text-inv-ink m-type-row-title font-bold">{item.name}</h3>
          <p className="text-inv-2xs font-medium text-mobile-tab-text">{item.sku}</p>
        </div>
        <MobileInvBadge status={item.status} />
      </div>
      <dl className="flex gap-2.5">
        <div className="flex flex-1 flex-col gap-0.75">
          <dt className="text-inv-2xs font-medium text-mobile-tab-text">Stock quantity</dt>
          <dd className="text-inv-base font-bold text-inv-ink">
            {item.quantity} {item.unit}
          </dd>
        </div>
        <div className="flex flex-1 flex-col gap-0.75">
          <dt className="text-inv-2xs font-medium text-mobile-tab-text">Expiration date</dt>
          <dd className="text-inv-sm font-semibold text-inv-ink">{item.expiration}</dd>
        </div>
      </dl>
      <hr className="border-mobile-tab-border" />
      <div className="flex min-h-10 items-center gap-1.5">
        <p className="flex-1 text-inv-xs font-semibold text-mobile-tab-text">{category}</p>
        {onEdit && (
        <button
          type="button"
          onClick={onEdit}
          className="flex min-h-11 cursor-pointer items-center gap-0.75 text-inv-xs font-semibold text-inv-link hover:underline"
        >
          Edit Details
          <img src={chevronIcon} alt="" className="size-3.25 -rotate-90" />
        </button>
        )}
      </div>
    </article>
  );
}
