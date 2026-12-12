import { useEffect, useState } from 'react';
import { describeApiError } from '../../../services/api';
import type { StockActivity } from '../../../data/admin/dashboard';
import {
  fetchAllTransactions,
  fetchInventoryItems,
  fetchRestockQueue,
  restockAlertText,
  toStockActivity,
  unitsById,
} from '../../../services/inventoryApi';
import { MobileLogCard } from './components/MobileLogCard';
import { MobileLowStockBanner } from './components/MobileLowStockBanner';
import { MobileScreenHeading } from './components/MobileScreenHeading';

/** Rows shown at first and added by each "Show more". */
const PAGE_SIZE = 30;

/** Inventory - Logs on mobile, wired to Spring Boot API. */
export function MobileInventoryLogPage() {
  const [logs, setLogs] = useState<StockActivity[]>([]);
  const [alert, setAlert] = useState({
    title: 'All stock levels healthy',
    detail: 'No items are currently below their safety threshold.',
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [shown, setShown] = useState(PAGE_SIZE);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [transactions, items, restockQueue] = await Promise.all([
          fetchAllTransactions(),
          fetchInventoryItems(),
          fetchRestockQueue(),
        ]);
        if (!active) return;

        // Same units and low-stock alert as the desktop Log.
        const units = unitsById(items);
        setLogs(transactions.map((tx) => toStockActivity(tx, units)));
        setAlert(restockAlertText(restockQueue));
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(describeApiError(err));
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <MobileScreenHeading eyebrow="STOCK MOVEMENT" title="Inventory Logs" />
      {error && (
        <div className="rounded-[12px] border border-red-300 bg-red-50 px-3 py-2 text-inv-xs font-medium text-red-700">
          {error}
        </div>
      )}
      <MobileLowStockBanner title={alert.title} detail={alert.detail} />
      {loading || logs.length === 0 ? (
        <p className="py-3 text-inv-xs font-medium text-mobile-tab-text">
          {loading ? 'Loading stock movement...' : 'No stock transactions recorded yet.'}
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {logs.slice(0, shown).map((activity) => (
            <li key={activity.id}>
              <MobileLogCard activity={activity} />
            </li>
          ))}
          {shown < logs.length && (
            <li>
              <button
                type="button"
                onClick={() => setShown((prev) => prev + PAGE_SIZE)}
                className="m-btn w-full cursor-pointer border border-mobile-tab-border bg-white text-navy"
              >
                Show more ({logs.length - shown} left)
              </button>
            </li>
          )}
        </ul>
      )}
    </>
  );
}
