import { useCallback, useEffect, useMemo, useState } from 'react';
import type { DistributionShare } from '../../data/admin/inventory';
import { itemGroupOf } from '../../data/admin/inventory';
import {
  SAMPLE_ACTIVITY,
  SAMPLE_BUNDLES,
  SAMPLE_DISPATCHES,
  SAMPLE_SHORTFALLS,
  levelOf,
  type ActivityEntry,
  type BundleSummary,
  type Dispatch,
  type MovementLog,
  type Shortfall,
} from '../../data/mayor/dashboard';
import {
  fetchAllTransactions,
  fetchBundles,
  fetchInventoryItems,
  fetchInventoryStatValues,
  type BackendBundleWithCalc,
  type BackendInventoryItem,
  type BackendStockTransaction,
  type InventoryStatKey,
} from '../../services/inventoryApi';

const DISPATCH_STORE = 'sinag.mayor.dispatches';

/** "Today, 10:40 AM", "Yesterday, 4:04 PM" or "Nov 20, 2:15 PM". */
export function activityTime(value: string | Date | undefined): string {
  if (!value) return 'Just now';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return 'Just now';
  const time = date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOfDay(new Date()) - startOfDay(date)) / 86_400_000);
  if (days === 0) return `Today, ${time}`;
  if (days === 1) return `Yesterday, ${time}`;
  return `${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}, ${time}`;
}

/**
 * The 3-day need per item. The backend has no need figure yet, so the item's own safety level
 * (lowStockThreshold, set per item in Inventory) stands in for it.
 */
function toShortfall(item: BackendInventoryItem): Shortfall {
  const group = itemGroupOf(item.category);
  const needed = Math.max(1, item.lowStockThreshold);
  const onHand = Math.max(0, item.quantity);
  const coverage = Math.round((onHand / needed) * 100);
  return {
    id: item.id,
    name: item.name,
    sku: item.sku,
    group: group.key,
    groupLabel: group.label,
    onHand,
    unit: item.unit,
    needed,
    coverage,
    level: levelOf(onHand, coverage),
    expiration: item.expirationDate,
    supplier: item.supplier,
    createdAt: item.createdAt ?? null,
  };
}

function toLog(tx: BackendStockTransaction, units: ReadonlyMap<number, string>): ActivityEntry {
  const unit = tx.itemId !== null ? units.get(tx.itemId) : undefined;
  return {
    id: String(tx.id),
    time: activityTime(tx.timestamp),
    item: tx.bundleName ?? tx.itemName ?? tx.itemSku ?? 'Inventory item',
    detail: tx.remarks || tx.transactionType,
    change: `${tx.quantityChanged > 0 ? '+' : ''}${tx.quantityChanged.toLocaleString('en-US')}${unit ? ` ${unit}` : ''}`,
    direction: tx.quantityChanged < 0 ? 'out' : 'in',
  };
}

function toBundle(bundle: BackendBundleWithCalc): BundleSummary {
  const ready = bundle.assembledCount ?? 0;
  if (ready > 0) {
    const low = ready < 50;
    return {
      id: String(bundle.id),
      name: bundle.name,
      headline: `${ready.toLocaleString('en-US')} bundle${ready === 1 ? '' : 's'}`,
      description: bundle.description || 'Pre-packed response kit',
      level: low ? 'low-stock' : 'in-stock',
      pill: low ? 'Low Stock' : 'Ready',
    };
  }
  const canMake = bundle.maxProducibleKits ?? 0;
  return {
    id: String(bundle.id),
    name: bundle.name,
    headline: `${canMake.toLocaleString('en-US')} more can be made`,
    description: bundle.bottleneckItemName ? `Limiting item: ${bundle.bottleneckItemName}` : bundle.description || 'No kits assembled yet',
    level: canMake > 0 ? 'low-stock' : 'no-stock',
    pill: canMake > 0 ? 'Low Stock' : 'No Stock',
  };
}

type ShareKey = DistributionShare['key'];
const SEGMENTS: readonly { key: ShareKey; label: string }[] = [
  { key: 'food', label: 'Food' },
  { key: 'beverages', label: 'Beverages' },
  { key: 'medicine', label: 'Medicine' },
  { key: 'equipment', label: 'Equipment' },
  { key: 'other', label: 'Others' },
];

/** Units on hand per Stock Distribution segment (same grouping as the admin Inventory overview). */
function stockShares(rows: readonly Shortfall[]): DistributionShare[] {
  const counts: Record<ShareKey, number> = { food: 0, beverages: 0, medicine: 0, equipment: 0, other: 0 };
  for (const row of rows) {
    const key: ShareKey =
      row.group === 'food' || row.group === 'beverages' || row.group === 'medicine' || row.group === 'equipment'
        ? row.group
        : 'other';
    counts[key] += row.onHand;
  }
  const total = Object.values(counts).reduce((sum, n) => sum + n, 0);
  return SEGMENTS.map(({ key, label }) => ({
    key,
    label,
    share: counts[key],
    percent: total > 0 ? Math.round((counts[key] / total) * 100) : 0,
  }));
}

/** Design shares (Figma 285:3158), used while the backend is offline. */
const SAMPLE_SHARES: DistributionShare[] = [
  { key: 'food', label: 'Food', share: 30, percent: 30 },
  { key: 'beverages', label: 'Beverages', share: 15, percent: 15 },
  { key: 'medicine', label: 'Medicine', share: 15, percent: 15 },
  { key: 'equipment', label: 'Equipment', share: 25, percent: 25 },
  { key: 'other', label: 'Others', share: 15, percent: 15 },
];

const SAMPLE_LOGS: readonly MovementLog[] = [
  { id: 's1', time: 'Today, 10:40 AM', detail: 'Dispatched to Purok 1', change: '-50 boxes', direction: 'out' },
  { id: 's2', time: 'Yesterday, 4:04 PM', detail: 'Prepositioned at Albay Astrodome', change: '-120 boxes', direction: 'out' },
  { id: 's3', time: 'Nov 20, 2:15 PM', detail: 'Received from DSWD Region V', change: '+300 boxes', direction: 'in' },
];

function loadDispatches(): Dispatch[] {
  try {
    const saved = window.localStorage.getItem(DISPATCH_STORE);
    if (!saved) return [...SAMPLE_DISPATCHES];
    return (JSON.parse(saved) as (Omit<Dispatch, 'createdAt'> & { createdAt: string })[]).map((d) => ({
      ...d,
      createdAt: new Date(d.createdAt),
    }));
  } catch {
    return [...SAMPLE_DISPATCHES];
  }
}

export interface MayorDashboardData {
  /** False until the inventory API answers; sample (Figma) content is shown meanwhile and when offline. */
  live: boolean;
  error: string | null;
  /** The four Inventory overview figures (GET dashboard/summary), sample figures while offline. */
  overview: { total: number; ready: number; lowStock: number; stockUnits: number };
  shortfalls: Shortfall[];
  shares: DistributionShare[];
  activity: ActivityEntry[];
  bundles: BundleSummary[];
  logsFor: (row: Shortfall) => MovementLog[];
  dispatches: Dispatch[];
  setDispatches: (update: (prev: Dispatch[]) => Dispatch[]) => void;
  reload: () => void;
}

export function useMayorDashboard(): MayorDashboardData {
  const [items, setItems] = useState<BackendInventoryItem[] | null>(null);
  const [bundles, setBundles] = useState<BackendBundleWithCalc[] | null>(null);
  const [transactions, setTransactions] = useState<BackendStockTransaction[]>([]);
  const [stats, setStats] = useState<Record<InventoryStatKey, number> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const [dispatches, setDispatchState] = useState<Dispatch[]>(loadDispatches);

  useEffect(() => {
    let active = true;
    Promise.all([fetchInventoryItems(), fetchBundles(), fetchAllTransactions(), fetchInventoryStatValues()])
      .then(([itemList, bundleList, txList, values]) => {
        if (!active) return;
        setItems(itemList);
        setBundles(bundleList);
        setTransactions([...txList].sort((a, b) => b.timestamp.localeCompare(a.timestamp)));
        setStats(values);
        setError(null);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to reach the inventory backend');
      });
    return () => {
      active = false;
    };
  }, [version]);

  const setDispatches = useCallback((update: (prev: Dispatch[]) => Dispatch[]) => {
    setDispatchState((prev) => {
      const next = update(prev);
      try {
        window.localStorage.setItem(DISPATCH_STORE, JSON.stringify(next));
      } catch {
        // Storage full or blocked: the list still works for this visit.
      }
      return next;
    });
  }, []);

  const reload = useCallback(() => setVersion((v) => v + 1), []);

  return useMemo(() => {
    const live = items !== null;
    const units = new Map((items ?? []).map((item) => [item.id, item.unit]));
    const shortfalls = live
      ? items.map(toShortfall).sort((a, b) => a.coverage - b.coverage || a.name.localeCompare(b.name))
      : [...SAMPLE_SHORTFALLS];

    const bundleRows = bundles ? bundles.map(toBundle) : [...SAMPLE_BUNDLES];

    return {
      live,
      error,
      overview: {
        total: stats?.total ?? (live ? items.length : 2742),
        ready: stats?.ready ?? (bundles ? bundles.reduce((sum, b) => sum + (b.assembledCount ?? 0), 0) : 380),
        lowStock: stats?.['low-stock'] ?? shortfalls.filter((row) => row.level !== 'in-stock').length,
        stockUnits: stats?.['stock-units'] ?? shortfalls.reduce((sum, row) => sum + row.onHand, 0),
      },
      shortfalls,
      shares: live ? stockShares(shortfalls) : SAMPLE_SHARES,
      activity: live ? transactions.slice(0, 3).map((tx) => toLog(tx, units)) : [...SAMPLE_ACTIVITY],
      bundles: bundleRows.slice(0, 4),
      logsFor: (row: Shortfall) =>
        row.id === null ? [...SAMPLE_LOGS] : transactions.filter((tx) => tx.itemId === row.id).slice(0, 3).map((tx) => toLog(tx, units)),
      dispatches,
      setDispatches,
      reload,
    };
  }, [items, bundles, transactions, stats, error, dispatches, setDispatches, reload]);
}
