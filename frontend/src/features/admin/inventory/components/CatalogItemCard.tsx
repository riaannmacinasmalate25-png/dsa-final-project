import { ITEM_CATEGORY_CHIPS, ITEM_STATUS_LABEL, type InventoryItem } from '../../../../data/admin/inventory';
import { QuantityStepper } from './QuantityStepper';

interface CatalogItemCardProps {
  item: InventoryItem;
  perBundle: number;
  maxPerBundle?: number;
  /** In the bundle. */
  checked: boolean;
  onToggle?: () => void;
  /** Setting a quantity also adds the item to the bundle. */
  onChangeQty?: (next: number) => void;
}

/**
 * One card of the bundle popups' Item catalog (Figma 2370:7409): name, SKU and stock group, stock and status,
 * and the per-bundle quantity. Clicking the card adds or removes the item; included cards get a navy outline.
 */
export function CatalogItemCard({ item, perBundle, maxPerBundle, checked, onToggle, onChangeQty }: CatalogItemCardProps) {
  const unavailable = item.status === 'no-stock' || item.status === 'expired';
  const category = ITEM_CATEGORY_CHIPS.find((chip) => chip.key === item.category)?.label ?? item.category;

  return (
    <article
      className={`relative flex h-43 w-full min-w-0 flex-col rounded-field border bg-field-fill px-2.75 pt-4 pb-2.5 text-catalog-ink ${checked ? 'border-navy ring-1 ring-navy' : 'border-catalog-border'}`}
    >
      <button
        type="button"
        aria-pressed={checked}
        disabled={unavailable && !checked}
        title={item.name}
        onClick={onToggle}
        className="absolute inset-0 cursor-pointer rounded-field disabled:cursor-default"
      >
        <span className="sr-only">
          {checked ? 'Remove' : 'Add'} {item.name} {checked ? 'from' : 'to'} the bundle
        </span>
      </button>
      {/* Long names end in "…"; the full name shows on hover (title on the card button). */}
      <p className={`pointer-events-none relative truncate text-subtitle font-bold ${unavailable ? '' : 'text-navy'}`}>{item.name}</p>
      <p className="pointer-events-none relative mt-2 truncate text-caption leading-tight whitespace-pre">
        {item.sku}  ·  {category}
      </p>
      <p className="pointer-events-none relative mt-2 text-caption">
        {item.quantity} {item.unit}  ·  {ITEM_STATUS_LABEL[item.status]}
      </p>
      {unavailable && !checked ? (
        <p className="pointer-events-none relative mt-1 text-caption">
          {item.status === 'expired' ? 'Expired · cannot be bundled' : 'Unavailable until restocked'}
        </p>
      ) : (
        <>
          <p className="pointer-events-none relative mt-1 text-caption">
            {unavailable ? 'Out of stock · click to remove' : 'Qty per bundle'}
          </p>
          <div className="relative mt-auto self-center">
            <QuantityStepper
              value={perBundle}
              unit={item.unit}
              size="compact"
              min={0}
              max={maxPerBundle}
              onChange={onChangeQty}
            />
          </div>
        </>
      )}
    </article>
  );
}
