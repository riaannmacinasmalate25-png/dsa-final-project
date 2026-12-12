import { ITEM_STATUS_LABEL, type ItemStatus } from '../../../../data/admin/inventory';
import { ITEM_PILL_SIZE } from './pillSize';

const STATUS: Record<ItemStatus, { bg: string; ink: string; dot: string }> = {
  'in-stock': { bg: 'bg-status-in', ink: 'text-status-in-ink', dot: 'bg-zone-safe' },
  'low-stock': { bg: 'bg-status-low', ink: 'text-status-low-ink', dot: 'bg-status-low-dot' },
  deployed: { bg: 'bg-status-deployed', ink: 'text-status-deployed-ink', dot: 'bg-status-deployed-ink' },
  'no-stock': { bg: 'bg-status-none', ink: 'text-status-none-ink', dot: 'bg-status-none-dot' },
  expired: { bg: 'bg-status-none', ink: 'text-status-none-ink', dot: 'bg-status-none-dot' },
};

interface StockStatusBadgeProps {
  status: ItemStatus;
  /** Overrides the default label, e.g. "Ready" on bundle cards. */
  label?: string;
  /** Uses the fixed pill size shared with CategoryPill, so item-list pills line up. */
  uniform?: boolean;
}

/** Pill showing an item's stock status with a colored dot. */
export function StockStatusBadge({ status, label, uniform = false }: StockStatusBadgeProps) {
  const look = STATUS[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-info text-label font-bold ${uniform ? `${ITEM_PILL_SIZE} justify-center px-2` : 'h-8.75 px-2.5'} ${look.bg} ${look.ink}`}>
      <span className={`h-2.5 w-2 rounded-full ${look.dot}`} />
      {label ?? ITEM_STATUS_LABEL[status]}
    </span>
  );
}
