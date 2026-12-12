import { useEffect, useState } from 'react';
import closeIcon from '../../../../assets/close.svg';
import checkIcon from '../../../../assets/admin/queue/check-white.svg';
import { itemGroupOf } from '../../../../data/admin/inventory';
import {
  assembleBundle,
  createBundle,
  fetchBundlePools,
  restoreBundle,
  updateBundle,
  type BundlePool,
  type toUiBundle,
} from '../../../../services/inventoryApi';
import { describeApiError } from '../../../../services/api';
import { archiveBundle } from '../../../../services/inventoryArchive';
import { useToast } from '../../../../features/admin/inventory/toast/toastContext';
import { formatUniformName } from '../../../../utils/formatName';
import { MobileFormScreen } from './MobileFormScreen';
import { MobileStepper } from './MobileStepper';

/**
 * One product of the catalog, as on desktop: every brand and supply of the product together. backendId is the
 * pool's representative item id (sent as the bundle line); quantity is its unexpired stock.
 */
interface CatalogEntry {
  id: string;
  backendId: number;
  name: string;
  unit: string;
  quantity: number;
  categoryLabel: string;
  supplies: string;
  pool: BundlePool;
}
type EditableBundle = ReturnType<typeof toUiBundle>;

function toCatalogEntry(pool: BundlePool): CatalogEntry {
  const count = pool.brands.length;
  return {
    id: String(pool.itemId),
    backendId: pool.itemId,
    name: pool.label,
    unit: pool.unit,
    quantity: pool.usableStock,
    categoryLabel: itemGroupOf(pool.category).label,
    supplies: count === 1 ? pool.brands[0].name : `${count} supplies`,
    pool,
  };
}

/** The catalog entry a saved recipe line belongs to: the line's item may be any brand of the product. */
function entryOfLine(catalog: readonly CatalogEntry[], lineItemId: number): CatalogEntry | undefined {
  return catalog.find(
    (entry) => entry.backendId === lineItemId || entry.pool.brands.some((brand) => brand.itemId === lineItemId),
  );
}

interface MobileAddBundleProps {
  bundle?: EditableBundle;
  onClose: () => void;
  onSaved: () => void;
}

const TITLE_ID = 'mobile-add-bundle-title';
const INPUT_CLASS =
  'h-11.5 w-full rounded-card border border-mobile-tab-border bg-inv-page px-2.75 text-inv-base text-inv-ink outline-none focus:border-inv-link placeholder:text-mobile-tab-text';

/** Add / Edit bundle on mobile, wired to Spring Boot API; same rules as the desktop Add bundle. */
export function MobileAddBundle({ bundle, onClose, onSaved }: MobileAddBundleProps) {
  const [catalog, setCatalog] = useState<CatalogEntry[]>([]);
  const [selected, setSelected] = useState<Record<number, { checked: boolean; qty: number }>>({});
  const [name, setName] = useState(bundle?.name ?? '');
  const [description, setDescription] = useState(bundle?.description ?? '');
  const [quantity, setQuantity] = useState(bundle ? 0 : 1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Per-bundle quantity each product had before the edit, for the stock it gives back.
  const [originalQty, setOriginalQty] = useState<Record<number, number>>({});
  // Contents as loaded, so closing with unsaved changes can ask first.
  const [loadedSelection, setLoadedSelection] = useState<string | null>(null);
  const toast = useToast();
  const isDirty =
    name !== (bundle?.name ?? '') ||
    description !== (bundle?.description ?? '') ||
    quantity !== (bundle ? 0 : 1) ||
    (loadedSelection !== null && JSON.stringify(selected) !== loadedSelection);
  const confirmDiscard = () => !isDirty || window.confirm('Discard your changes to this bundle?');
  const requestClose = () => {
    if (confirmDiscard()) onClose();
  };

  useEffect(() => {
    let active = true;
    async function loadCatalog() {
      try {
        const pools = await fetchBundlePools();
        if (!active) return;
        const mapped = pools.map(toCatalogEntry);
        setCatalog(mapped);

        // 0 = not in the bundle yet.
        const initial: Record<number, { checked: boolean; qty: number }> = {};
        for (const entry of mapped) initial[entry.backendId] = { checked: false, qty: 0 };
        const before: Record<number, number> = {};
        const lines = bundle
          ? bundle.recipePools.length > 0
            ? bundle.recipePools.map((line) => ({ itemId: line.itemId, qty: line.quantityRequired }))
            : bundle.recipeItems.filter((ri) => ri.item).map((ri) => ({ itemId: ri.item.id, qty: ri.quantityRequired }))
          : [];
        for (const line of lines) {
          const entry = entryOfLine(mapped, line.itemId);
          if (!entry) continue;
          initial[entry.backendId] = { checked: true, qty: line.qty };
          before[entry.backendId] = line.qty;
        }
        setSelected(initial);
        setLoadedSelection(JSON.stringify(initial));
        setOriginalQty(before);
      } catch (err) {
        if (!active) return;
        setError(describeApiError(err));
      }
    }
    void loadCatalog();
    return () => {
      active = false;
    };
  }, [bundle]);

  const contents = catalog.filter((entry) => selected[entry.backendId]?.checked);
  const minQuantity = bundle ? 0 : 1;
  const assembledCount = bundle?.count ?? 0;

  const getOriginalQty = (backendId: number) => originalQty[backendId] ?? 0;

  const getMaxPerBundle = (entry: CatalogEntry) => {
    const oldQty = getOriginalQty(entry.backendId);
    const totalAvailable = entry.quantity + oldQty * assembledCount;
    const totalBundles = assembledCount + quantity;
    return totalBundles > 0 ? Math.floor(totalAvailable / totalBundles) : totalAvailable;
  };

  const maxProducible =
    contents.length === 0
      ? 0
      : Math.max(
          0,
          Math.min(
            ...contents.map((entry) => {
              const newQty = Math.max(1, selected[entry.backendId]?.qty ?? 1);
              const oldQty = getOriginalQty(entry.backendId);
              const availableAfterEdit = entry.quantity + (oldQty - newQty) * assembledCount;
              return Math.floor(availableAfterEdit / newQty);
            }),
          ),
        );

  /** Adds or removes a product; returns false when stock does not allow adding it. */
  const toggleItem = (backendId: number): boolean => {
    const entry = catalog.find((c) => c.backendId === backendId);
    const currentlyChecked = Boolean(selected[backendId]?.checked);

    if (!currentlyChecked && entry) {
      if (entry.quantity <= 0) {
        setError(`Cannot add "${entry.name}": no unexpired stock in any brand or supply.`);
        return false;
      }
      const maxAllowed = getMaxPerBundle(entry);
      if (maxAllowed < 1) {
        setError(
          `Not enough stock for "${entry.name}": ${entry.quantity} ${entry.unit} available for ${assembledCount + quantity} bundle(s).`,
        );
        return false;
      }
      setError(null);
    }

    // Quantity 0 means not in the bundle: adding starts at 1, removing goes back to 0.
    setSelected((prev) => ({
      ...prev,
      [backendId]: {
        checked: !currentlyChecked,
        qty: currentlyChecked ? 0 : Math.max(1, prev[backendId]?.qty ?? 0),
      },
    }));
    return true;
  };

  const updateItemQty = (backendId: number, qty: number) => {
    const entry = catalog.find((c) => c.backendId === backendId);
    // Down to 0 removes the product from the bundle.
    if (qty <= 0) {
      setSelected((prev) => ({ ...prev, [backendId]: { checked: false, qty: 0 } }));
      return;
    }
    // The first + adds the product, with the same stock checks as ticking it.
    if (!selected[backendId]?.checked && !toggleItem(backendId)) return;
    const maxAllowed = entry ? Math.max(1, getMaxPerBundle(entry)) : qty;
    setSelected((prev) => ({ ...prev, [backendId]: { checked: true, qty: Math.max(1, Math.min(qty, maxAllowed)) } }));
  };

  const handleSubmit = async () => {
    const formattedName = formatUniformName(name);
    if (!formattedName) {
      setError('Bundle name is required.');
      return;
    }
    setName(formattedName);
    if (contents.length === 0) {
      setError('Select at least one item from the catalog.');
      return;
    }
    if (quantity < minQuantity) {
      setError('Bundle quantity must be at least 1.');
      return;
    }
    if (quantity > maxProducible) {
      setError(`Not enough stock: current stock can make at most ${maxProducible} bundle(s).`);
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const payload = {
        // A new bundle sends no code; the backend generates the next one (BND-0001, ...).
        bundleCode: bundle?.bundleCode ?? '',
        name: formattedName,
        description: description.trim(),
        items: contents.map((entry) => ({
          itemId: entry.backendId,
          quantityRequired: selected[entry.backendId]?.qty ?? 1,
        })),
      };
      if (bundle) {
        await updateBundle(bundle.backendId, payload);
        if (quantity > 0) await assembleBundle(bundle.backendId, quantity);
      } else {
        await createBundle({ ...payload, quantity });
      }
      toast(bundle ? `Changes to ${formattedName} saved` : `${formattedName} created`);
      onSaved();
      onClose();
    } catch (err) {
      setError(describeApiError(err));
    } finally {
      setSaving(false);
    }
  };

  /** Same as desktop: archived bundles can be recovered from the Bundle Archive. */
  const handleArchive = async () => {
    if (!bundle) return;
    setSaving(true);
    setError(null);
    try {
      await archiveBundle(bundle);
      const id = bundle.backendId;
      toast(`${bundle.name} archived; ready bundles went back to stock`, {
        action: {
          label: 'Undo',
          onClick: async () => {
            await restoreBundle(id);
            onSaved();
          },
        },
      });
      onSaved();
      onClose();
    } catch (err) {
      setError(describeApiError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <MobileFormScreen
      titleId={TITLE_ID}
      onClose={onClose}
      canClose={confirmDiscard}
      closeButton={
        <button
          type="button"
          onClick={requestClose}
          aria-label="Close"
          className="m-btn-icon-lg absolute top-6 right-4 cursor-pointer border border-mobile-tab-border bg-white hover:bg-inv-page"
        >
          <img src={closeIcon} alt="" className="size-3" />
        </button>
      }
      footer={
        <>
          {!bundle ? (
            <button
              type="button"
              onClick={requestClose}
              className="m-btn min-w-0 flex-1 basis-0 cursor-pointer border border-mobile-tab-border bg-white text-inv-ink hover:bg-inv-page"
            >
              Cancel
            </button>
          ) : (
            <button
              type="button"
              disabled={saving}
              onClick={handleArchive}
              className="m-btn min-w-0 flex-1 basis-0 cursor-pointer border border-red-300 bg-white text-red-700 hover:bg-red-50 disabled:opacity-50"
            >
              {saving ? '...' : 'Archive'}
            </button>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={handleSubmit}
            className="m-btn min-w-0 flex-1 basis-0 cursor-pointer bg-navy text-white hover:brightness-125 disabled:opacity-50"
          >
            {saving ? 'Saving...' : bundle ? 'Save Changes' : `Add ${quantity} ${quantity === 1 ? 'bundle' : 'bundles'}`}
          </button>
        </>
      }
    >
      <header className="flex flex-col gap-1 pr-14">
        <p className="text-inv-2xs font-bold tracking-[1.05px] text-mobile-tab-text">BUNDLE RECORDS</p>
        <h2 id={TITLE_ID} className="text-inv-ink m-type-page-title">
          {bundle ? 'Edit bundle' : 'Add bundle'}
        </h2>
      </header>

      {error && (
        <div className="rounded-[12px] border border-red-300 bg-red-50 px-3 py-2 text-inv-xs font-medium text-red-700">
          {error}
        </div>
      )}

      <div className="flex flex-col gap-4 rounded-[14px] border border-mobile-tab-border bg-white p-3.5">
        <label className="flex flex-col gap-2">
          <span className="text-inv-sm font-semibold text-inv-ink">Bundle name</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => setName((prev) => formatUniformName(prev))}
            placeholder="e.g. Family Relief Bundle"
            className={INPUT_CLASS}
          />
        </label>
        <label className="flex flex-col gap-2">
          <span className="text-inv-sm font-semibold text-inv-ink">Bundle code</span>
          <input
            value={bundle?.bundleCode ?? ''}
            disabled
            placeholder="Generated when saved"
            className={`${INPUT_CLASS} disabled:opacity-60`}
          />
        </label>
        <label className="flex flex-col gap-2">
          <span className="text-inv-sm font-semibold text-inv-ink">Description</span>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Food, water, and hygiene supplies"
            className={INPUT_CLASS}
          />
        </label>
        <div className="flex flex-col gap-2">
          <span className="text-inv-sm font-semibold text-inv-ink">
            {bundle ? `Make more bundles (${bundle.count} available)` : 'Bundle quantity'}
          </span>
          <MobileStepper
            label="Bundle quantity"
            value={quantity}
            min={minQuantity}
            onChange={(next) => setQuantity(Math.max(minQuantity, next))}
          />
        </div>
        <p className={`text-inv-xs ${quantity > maxProducible ? 'font-bold text-red-700' : 'text-mobile-tab-text'}`}>
          {contents.length === 0
            ? 'Select items to see how many bundles current stock can make.'
            : `Current stock can make up to ${maxProducible} bundle(s). Assembling deducts items from inventory.`}
        </p>
      </div>

      <section aria-labelledby="catalog-title" className="flex flex-col gap-2">
        <div className="flex flex-col gap-1">
          <p className="text-inv-2xs font-bold tracking-[1.05px] text-mobile-tab-text">INVENTORY</p>
          <h3 id="catalog-title" className="text-inv-ink m-type-card-title">
            Item catalog
          </h3>
          <p className="text-inv-sm text-mobile-tab-text">Select multiple items. Set quantities per bundle.</p>
        </div>
        <ul className="flex flex-col gap-2">
          {catalog.map((item) => {
            const pick = selected[item.backendId] ?? { checked: false, qty: 0 };
            const unavailable = item.quantity <= 0;
            return (
              <li key={item.id} className="flex flex-col gap-2 rounded-[14px] border border-mobile-tab-border bg-white p-3">
                <div className="flex gap-3">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={pick.checked}
                    aria-label={item.name}
                    disabled={unavailable && !pick.checked}
                    onClick={() => toggleItem(item.backendId)}
                    className={`mt-0.5 flex size-5.5 shrink-0 cursor-pointer items-center justify-center rounded-[5px] border-[1.5px] disabled:cursor-not-allowed ${
                      pick.checked ? 'border-navy bg-navy' : 'border-mobile-tab-border bg-white'
                    }`}
                  >
                    {pick.checked && <img src={checkIcon} alt="" className="size-3.5" />}
                  </button>
                  <div className="flex min-w-0 flex-col gap-0.5">
                    {/* Long names end in "…"; the full name shows on hover or long-press. */}
                    <p title={item.name} className={`truncate text-inv-base font-bold ${unavailable ? 'text-mobile-tab-text' : 'text-inv-ink'}`}>{item.name}</p>
                    <p className="truncate text-inv-2xs whitespace-pre text-mobile-tab-text">
                      {item.supplies}  ·  {item.categoryLabel}
                    </p>
                    <p className="text-inv-2xs text-mobile-tab-text">
                      {item.quantity} {item.unit} usable · all brands and supplies
                    </p>
                  </div>
                </div>
                {unavailable && !pick.checked ? (
                  <p className="text-inv-xs text-mobile-tab-text">
                    No unexpired stock · unavailable until restocked
                  </p>
                ) : (
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-inv-xs text-mobile-tab-text">
                      {unavailable ? 'Out of stock · uncheck to remove' : 'Qty per bundle'}
                    </span>
                    <div className="w-36">
                      <MobileStepper
                        label={`${item.name} per bundle`}
                        value={pick.qty}
                        unit={item.unit}
                        min={0}
                        max={Math.max(1, getMaxPerBundle(item))}
                        onChange={(qty) => updateItemQty(item.backendId, qty)}
                      />
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="contents-title" className="flex flex-col gap-2 rounded-[14px] border border-mobile-tab-border bg-white p-3.5">
        <h3 id="contents-title" className="text-inv-ink m-type-card-title">
          Bundle contents
        </h3>
        <p className="text-inv-xs text-mobile-tab-text">Checked items are included. Quantities are per bundle.</p>
        {contents.length > 0 ? (
          <ul className="flex flex-col gap-1.5">
            {contents.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-2 rounded-card bg-inv-page px-3 py-2 text-inv-sm">
                <span className="min-w-0 flex-1 font-bold text-inv-ink">{item.name}</span>
                <span className="shrink-0 text-inv-xs text-mobile-tab-text tabular-nums">
                  {selected[item.backendId]?.qty ?? 1} {item.unit} / bundle
                </span>
                <button
                  type="button"
                  onClick={() => toggleItem(item.backendId)}
                  aria-label={`Remove ${item.name}`}
                  className="m-btn-icon ml-1 cursor-pointer text-mobile-tab-text hover:bg-red-50 hover:text-red-700"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-inv-xs text-mobile-tab-text">No items selected yet.</p>
        )}
      </section>
    </MobileFormScreen>
  );
}
