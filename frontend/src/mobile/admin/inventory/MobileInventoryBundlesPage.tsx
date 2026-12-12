import { useCallback, useEffect, useState } from 'react';
import { describeApiError } from '../../../services/api';
import plusIcon from '../../../assets/admin/inventory/add-navy.svg';
import { fetchBundles, toUiBundle } from '../../../services/inventoryApi';
import { MobileAddBundle } from './components/MobileAddBundle';
import { MobileInvBadge } from './components/MobileInvBadge';

type LoadedBundle = ReturnType<typeof toUiBundle>;

/** Inventory - Bundles on mobile, wired to Spring Boot API. readOnly (Mayor view) leaves out Add and View / Edit. */
export function MobileInventoryBundlesPage({ readOnly = false }: { readOnly?: boolean }) {
  const [bundles, setBundles] = useState<LoadedBundle[]>([]);
  const [formBundle, setFormBundle] = useState<'add' | LoadedBundle | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadBundles = useCallback(async () => {
    try {
      const raw = await fetchBundles();
      setBundles(raw.map(toUiBundle));
      setError(null);
    } catch (err) {
      setError(describeApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBundles();
  }, [loadBundles]);

  const totalReady = bundles.reduce((sum, b) => sum + b.count, 0);

  return (
    <>
      <section aria-labelledby="ready-bundles-title" className="relative flex flex-col rounded-[14px] bg-navy px-4 pt-6 pb-4 text-white">
        <p className="text-inv-2xs font-bold tracking-[1.05px] text-white/85">PRE - PACKED RESPONSE KITS</p>
        {!readOnly && (
        <button
          type="button"
          onClick={() => setFormBundle('add')}
          className="m-btn-compact absolute top-4 right-4 cursor-pointer bg-white text-navy hover:bg-inv-page"
        >
          <img src={plusIcon} alt="" className="h-4 w-3.5" />
          Add
        </button>
        )}
        <h2 id="ready-bundles-title" className="mt-5 m-type-section-header">
          READY BUNDLES
        </h2>
        <p className="mt-1 text-[44px] leading-13 font-bold tracking-[-1px] tabular-nums">{totalReady}</p>
        <p className="mt-2 text-inv-sm text-white/85">bundles available for deployment</p>
      </section>
      {error && (
        <div className="rounded-[12px] border border-red-300 bg-red-50 px-3 py-2 text-inv-xs font-medium text-red-700">
          {error}
        </div>
      )}
      <section aria-labelledby="bundles-title" className="flex flex-col gap-2.5">
        <h2 id="bundles-title" className="text-inv-ink m-type-card-title">
          Bundles
        </h2>
        {loading ? (
          <p role="status" className="py-2 text-inv-xs font-medium text-mobile-tab-text">
            Loading bundles...
          </p>
        ) : bundles.length === 0 ? (
          <p className="py-2 text-inv-xs font-medium text-mobile-tab-text">
            {readOnly ? 'No bundles available yet.' : <>No bundles available yet. Tap &ldquo;Add&rdquo; to assemble relief bundles.</>}
          </p>
        ) : (
          <ul className="flex flex-col gap-2.5">
            {bundles.map((bundle) => (
              <li key={bundle.id} className="flex flex-col gap-2 rounded-[14px] border border-mobile-tab-border bg-white p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-inv-ink m-type-row-title font-bold">{bundle.name}</h3>
                  <MobileInvBadge status={bundle.status === 'ready' ? 'in-stock' : 'low-stock'} label={bundle.status === 'ready' ? 'Ready' : 'Low Stock'} />
                </div>
                <p className="text-xl leading-6 font-bold text-inv-ink">{bundle.count} bundles</p>
                <p className="text-inv-sm text-mobile-tab-text">{bundle.contents}</p>
                <div className="mt-1 flex items-center justify-between border-t border-mobile-tab-border/60 pt-2">
                  <span className="text-inv-2xs text-mobile-tab-text">
                    Stock can make {bundle.maxProducibleKits} more
                  </span>
                  {!readOnly && (
                  <button
                    type="button"
                    onClick={() => setFormBundle(bundle)}
                    className="cursor-pointer text-inv-xs font-bold text-inv-link hover:underline"
                  >
                    View / Edit &gt;
                  </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
      {formBundle && !readOnly && (
        <MobileAddBundle
          bundle={formBundle === 'add' ? undefined : formBundle}
          onClose={() => setFormBundle(null)}
          onSaved={() => void loadBundles()}
        />
      )}
    </>
  );
}
