import { ITEM_STATUS_LABEL, type ItemStatus } from '../../../../data/admin/inventory';

const LOOK: Record<ItemStatus, string> = {
  'in-stock': 'bg-inv-in text-inv-in-ink',
  'low-stock': 'bg-inv-low text-inv-low-ink',
  deployed: 'bg-inv-deployed text-inv-deployed-ink',
  'no-stock': 'bg-inv-none text-inv-none-ink',
  // Same look as no-stock, like the desktop StockStatusBadge.
  expired: 'bg-inv-none text-inv-none-ink',
};

interface MobileInvBadgeProps {
  status: ItemStatus;
  /** Overrides the label, e.g. "Ready" on bundle cards. */
  label?: string;
}

/** Small status pill on mobile inventory cards (In Stock, Low Stock, Deployed, No Stock). */
export function MobileInvBadge({ status, label }: MobileInvBadgeProps) {
  return (
    <span className={`shrink-0 rounded-full px-2 py-1 whitespace-nowrap ${LOOK[status]} m-type-pill`}>
      {label ?? ITEM_STATUS_LABEL[status]}
    </span>
  );
}
