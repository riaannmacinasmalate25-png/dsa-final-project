import { useEffect, useMemo, useState } from 'react';
import { searchText } from '../../../lib/fieldRules';
import type { StockActivity } from '../../../data/admin/dashboard';
import { describeApiError } from '../../../services/api';
import {
  fetchAllTransactions,
  fetchInventoryItems,
  fetchRestockQueue,
  restockAlertText,
  toStockActivity,
  unitsById,
  type BackendStockTransaction,
} from '../../../services/inventoryApi';
import { LowStockAlert } from '../dashboard/components/LowStockAlert';
import { ActivityCard } from './components/ActivityCard';
import { LogHeader } from './components/LogHeader';

/** Rows shown at first and added by each "Show more", so a long log stays quick to read. */
const PAGE_SIZE = 30;

type Direction = 'all' | 'in' | 'out';

interface LogEntry {
  activity: StockActivity;
  /** Lower-case text the search matches: item, SKU, bundle, reason and type. */
  haystack: string;
  /** Local date yyyy-mm-dd, for the date filter. */
  day: string;
}

const FILTER_BOX =
  'h-10 rounded-field border-[0.5px] border-black/17 bg-field-fill px-3 text-subtitle font-medium text-legend-ink outline-none focus:border-navy';

function localDay(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function toEntry(tx: BackendStockTransaction, units: ReadonlyMap<number, string>): LogEntry {
  return {
    activity: toStockActivity(tx, units),
    haystack: [tx.itemName, tx.itemSku, tx.bundleName, tx.remarks, tx.transactionType].join(' ').toLowerCase(),
    day: localDay(tx.timestamp),
  };
}

/** Inventory - Log tab, Stock movement (Figma 2370:6406): every stock transaction, searchable and filterable. */
export function InventoryLogPage() {
  const [entries, setEntries] = useState<LogEntry[]>([]);
  const [alert, setAlert] = useState<{ title: string; detail: string }>({
    title: 'All stock levels healthy',
    detail: 'No items are currently below their safety threshold.',
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [direction, setDirection] = useState<Direction>('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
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

        const units = unitsById(items);
        setEntries(transactions.map((tx) => toEntry(tx, units)));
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

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return entries.filter(
      (entry) =>
        (!query || entry.haystack.includes(query)) &&
        (direction === 'all' || entry.activity.direction === direction) &&
        (!from || entry.day >= from) &&
        (!to || entry.day <= to),
    );
  }, [entries, search, direction, from, to]);

  const filtering = search.trim() !== '' || direction !== 'all' || from !== '' || to !== '';
  // Any filter change starts the list from the top again.
  const update = <T,>(set: (value: T) => void) => (value: T) => {
    set(value);
    setShown(PAGE_SIZE);
  };
  const clearFilters = () => {
    setSearch('');
    setDirection('all');
    setFrom('');
    setTo('');
    setShown(PAGE_SIZE);
  };

  return (
    <>
      <LogHeader />
      <div className="flex flex-col page-canvas">
        {error && (
          <div role="alert" className="mt-4 rounded-info border border-red-300 bg-red-50 px-4 py-2.5 text-subtitle font-medium text-red-700">
            {error}
          </div>
        )}
        <div>
          <LowStockAlert title={alert.title} detail={alert.detail} size="log" />
        </div>

        <div role="search" aria-label="Filter stock movement" className="mt-8 flex flex-wrap items-end gap-3">
          <label className="flex min-w-60 flex-1 flex-col gap-1 text-caption font-semibold text-legend-ink/70">
            Search
            <input
              type="search"
              value={search}
              onChange={(e) => update(setSearch)(searchText.format(e.target.value))}
              placeholder="Item, SKU, bundle or reason"
              className={FILTER_BOX}
            />
          </label>
          <label className="flex flex-col gap-1 text-caption font-semibold text-legend-ink/70">
            Movement
            <select value={direction} onChange={(e) => update(setDirection)(e.target.value as Direction)} className={FILTER_BOX}>
              <option value="all">All movements</option>
              <option value="in">Stock in</option>
              <option value="out">Stock out</option>
            </select>
          </label>
          <label className="flex flex-col gap-1 text-caption font-semibold text-legend-ink/70">
            From
            <input type="date" value={from} max={to || undefined} onChange={(e) => update(setFrom)(e.target.value)} className={FILTER_BOX} />
          </label>
          <label className="flex flex-col gap-1 text-caption font-semibold text-legend-ink/70">
            To
            <input type="date" value={to} min={from || undefined} onChange={(e) => update(setTo)(e.target.value)} className={FILTER_BOX} />
          </label>
          {filtering && (
            <button type="button" onClick={clearFilters} className="h-10 cursor-pointer px-2 text-subtitle font-semibold text-navy underline underline-offset-2">
              Clear filters
            </button>
          )}
        </div>
        {loading ? (
          <p role="status" className="mt-10 text-subtitle font-medium text-legend-ink/60">
            Loading stock movement...
          </p>
        ) : filtered.length === 0 ? (
          <p className="mt-10 text-subtitle font-medium text-legend-ink/60">
            {filtering ? 'No stock movement matches these filters.' : 'No stock transactions recorded yet.'}
          </p>
        ) : (
          <>
            <p className="mt-6 text-caption font-medium text-legend-ink/60" aria-live="polite">
              Showing {Math.min(shown, filtered.length)} of {filtered.length} movement{filtered.length === 1 ? '' : 's'}
            </p>
            <div className="mt-3 grid grid-cols-1 gap-y-4 pl-0.5">
              {filtered.slice(0, shown).map((entry) => (
                <ActivityCard key={entry.activity.id} activity={entry.activity} size="log" />
              ))}
            </div>
            {shown < filtered.length && (
              <button
                type="button"
                onClick={() => setShown((prev) => prev + PAGE_SIZE)}
                className="mx-auto mt-6 cursor-pointer rounded-card border border-black/17 bg-white px-5 py-2.5 text-subtitle font-semibold text-navy shadow-raised hover:bg-field-fill"
              >
                Show {Math.min(PAGE_SIZE, filtered.length - shown)} more
              </button>
            )}
          </>
        )}
      </div>
    </>
  );
}
