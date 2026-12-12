import { Button } from '../../../../components/Button';
import { ExitTab } from '../../../../components/ExitTab';
import { Modal } from '../../../../components/Modal';
import type { toUiBundle } from '../../../../services/inventoryApi';

type LoadedBundle = ReturnType<typeof toUiBundle>;

interface ViewBundleModalProps {
  bundle: LoadedBundle;
  onClose: () => void;
  onEdit: () => void;
  onArchive: () => void;
  archiving?: boolean;
}

const TITLE_ID = 'view-bundle-title';

/**
 * Bundle details popup (Figma 2370:7505): available bundles, how many more stock can make and the limiting item,
 * the recipe contents, then Archive and Edit bundle.
 */
export function ViewBundleModal({ bundle, onClose, onEdit, onArchive, archiving }: ViewBundleModalProps) {
  return (
    <Modal onClose={onClose} labelledBy={TITLE_ID} tinted contained>
      <div className="relative flex w-212.75 flex-col rounded-form bg-white px-10 pt-13 pb-10">
        <ExitTab onExit={onClose} className="absolute top-17.75 left-full" />
        <p className="text-body leading-tight text-legend-ink/80">BUNDLE DETAILS · {bundle.bundleCode}</p>
        <h2 id={TITLE_ID} className="text-legend-ink font-heading text-display">
          {bundle.name}
        </h2>

        <div className="mt-4 grid grid-cols-2 gap-4 rounded-info border border-catalog-border bg-field-fill px-3 py-4">
          <div>
            <p className="text-caption font-bold text-legend-ink/60">AVAILABLE BUNDLES</p>
            <p className="mt-1 type-kpi-value text-navy">{bundle.count} {bundle.count === 1 ? 'bundle' : 'bundles'}</p>
          </div>
          <div>
            <p className="text-caption font-bold text-legend-ink/60">STOCK CAN STILL MAKE</p>
            <p className="mt-1 type-kpi-value text-navy">{bundle.maxProducibleKits} more</p>
            {bundle.bottleneckItemName && (
              <p className="text-caption font-medium text-attention-ink">Limiting item: {bundle.bottleneckItemName}</p>
            )}
          </div>
        </div>

        <h3 className="mt-6 text-card-title font-bold text-navy">Recipe Contents</h3>
        <ul aria-label="Recipe contents" className="mt-3 flex max-h-74 flex-col gap-2 overflow-y-scroll pr-2 [scrollbar-color:var(--color-catalog-ink)_transparent]">
          {bundle.recipeItems.length === 0 ? (
            <li className="text-subtitle text-hint-ink">No recipe items configured.</li>
          ) : (
            bundle.recipeItems.map((ri) => {
              // The line as a product: its label and the unexpired stock of all its brands and supplies.
              const pool = bundle.recipePools.find((p) => p.itemId === ri.item?.id);
              const unit = pool?.unit ?? ri.item?.unit ?? 'pcs';
              return (
                <li
                  key={ri.id}
                  className="flex items-center justify-between min-h-17 rounded-field border border-catalog-border bg-field-fill px-5 py-3"
                >
                  <div>
                    <p className="text-subtitle font-bold text-navy">{pool?.label ?? ri.item?.name ?? 'Item'}</p>
                    <p className="text-caption text-catalog-ink">All brands and supplies, closest to expiry first</p>
                  </div>
                  <div className="text-right">
                    <p className="text-subtitle font-bold text-navy">
                      {ri.quantityRequired} {unit} / bundle
                    </p>
                    <p className="text-caption text-catalog-ink">
                      In stock: {pool?.usableStock ?? ri.item?.quantity ?? 0} {unit}
                    </p>
                  </div>
                </li>
              );
            })
          )}
        </ul>

        <div className="mt-9 flex gap-3.5">
          <Button
            variant="plain"
            size="form"
            disabled={archiving}
            className="w-55.5 rounded-field border-[1.5px]! border-archive-border! bg-white text-archive-ink! hover:bg-red-50"
            onClick={onArchive}
          >
            {archiving ? 'Archiving...' : 'Archive'}
          </Button>
          <Button variant="navy" size="form" className="flex-1 rounded-field" onClick={onEdit}>
            Edit bundle
          </Button>
        </div>
      </div>
    </Modal>
  );
}
