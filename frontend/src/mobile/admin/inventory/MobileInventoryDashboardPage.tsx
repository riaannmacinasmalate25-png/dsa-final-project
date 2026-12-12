import { useEffect, useState } from 'react';
import { describeApiError } from '../../../services/api';
import deployedIllustration from '../../../assets/admin/dashboard/deployed.svg';
import lowStockIllustration from '../../../assets/admin/dashboard/low-stock.svg';
import readyBundlesIllustration from '../../../assets/admin/dashboard/ready-bundles.svg';
import totalItemsIllustration from '../../../assets/admin/dashboard/total-items.svg';
import type { StockActivity } from '../../../data/admin/dashboard';
import type { DistributionShare, OverviewStat } from '../../../data/admin/inventory';
import {
  computeStockDistribution,
  fetchInventoryItems,
  fetchInventoryStatValues,
  fetchRecentTransactions,
  fetchRestockQueue,
  restockAlertText,
  toStockActivity,
  unitsById,
} from '../../../services/inventoryApi';
import { MobileLogCard } from './components/MobileLogCard';
import { MobileLowStockBanner } from './components/MobileLowStockBanner';
import { MobileScreenHeading } from './components/MobileScreenHeading';
import { MobileStockCard } from './components/MobileStockCard';

const MOBILE_NOTE: Record<OverviewStat['key'], string> = {
  ready: 'text-mobile-tab-text',
  total: 'text-inv-in-ink',
  'low-stock': 'text-inv-low-ink',
  'stock-units': 'text-inv-link',
};

/** Inventory - Dashboard on mobile, wired to Spring Boot API. The Mayor view greets the Mayor. */
export function MobileInventoryDashboardPage({ greetName = 'Admin' }: { greetName?: string }) {
  const [stats, setStats] = useState<OverviewStat[]>([
    {
      key: 'total',
      label: 'Total Items',
      value: null,
      note: 'In catalog',
      noteClass: 'text-inv-in-ink',
      illustration: totalItemsIllustration,
      illustrationClass: 'h-7.5 w-8.5',
    },
    {
      key: 'ready',
      label: 'Ready Bundles',
      value: null,
      note: 'For deployment',
      noteClass: 'text-mobile-tab-text',
      illustration: readyBundlesIllustration,
      illustrationClass: 'h-7.5 w-8.5',
    },
    {
      key: 'low-stock',
      label: 'Low Stock Alert',
      value: null,
      note: 'Needs attention',
      noteClass: 'text-inv-low-ink',
      illustration: lowStockIllustration,
      illustrationClass: 'h-7.5 w-8.5',
    },
    {
      key: 'stock-units',
      label: 'Total Stock Units',
      value: null,
      note: 'Units on hand',
      noteClass: 'text-inv-link',
      illustration: deployedIllustration,
      illustrationClass: 'h-7.5 w-8.5',
    },
  ]);
  const [stockShares, setStockShares] = useState<DistributionShare[]>(() => computeStockDistribution([]));
  const [alert, setAlert] = useState({
    title: 'All stock levels healthy',
    detail: 'No items are currently below their safety threshold.',
  });
  const [activities, setActivities] = useState<StockActivity[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [values, items, transactions, restockQueue] = await Promise.all([
          fetchInventoryStatValues(),
          fetchInventoryItems(),
          fetchRecentTransactions(),
          fetchRestockQueue(),
        ]);
        if (!active) return;
        // Same numbers as the desktop dashboards.
        setStats((prev) => prev.map((card) => ({ ...card, value: values[card.key] })));

        setStockShares(computeStockDistribution(items));

        // One entry per product, judged on its total across all supplies and brands (as on desktop).
        setAlert(restockAlertText(restockQueue));

        setActivities(transactions.slice(0, 4).map((tx) => toStockActivity(tx, unitsById(items))));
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
      <MobileScreenHeading eyebrow="OVERVIEW" title={`Good day, ${greetName}!`} subtitle="Status of relief supplies" />
      {error && (
        <div className="rounded-[12px] border border-red-300 bg-red-50 px-3 py-2 text-inv-xs font-medium text-red-700">
          Could not load the latest numbers: {error}
        </div>
      )}
      <ul className="grid grid-cols-2 gap-2">
        {stats.map((stat) => (
          <li key={stat.key} className="flex flex-col gap-1.25 rounded-[14px] border border-mobile-tab-border bg-white p-2.5">
            <p className="text-inv-xs font-semibold text-mobile-tab-text">{stat.label}</p>
            <p className="flex items-center gap-0.5">
              <span className="flex-1 text-inv-ink tabular-nums m-type-kpi-value">{stat.value ?? '…'}</span>
              <img src={stat.illustration} alt="" className="h-7.5 w-8.5 object-contain" />
            </p>
            <p className={`text-inv-2xs font-semibold ${MOBILE_NOTE[stat.key]}`}>
              {stat.trendUp && '↑ '}
              {stat.note}
            </p>
          </li>
        ))}
      </ul>
      <MobileStockCard categories={stockShares} />
      <section aria-labelledby="inv-live-title" className="flex flex-col gap-2">
        <div className="flex flex-col gap-0.75">
          <h2 id="inv-live-title" className="text-inv-ink m-type-card-title">
            Live activity
          </h2>
          <p className="text-inv-xs text-mobile-tab-text">Urgent Alerts &amp; Recent Stock Logs</p>
        </div>
        <MobileLowStockBanner title={alert.title} detail={alert.detail} />
        {activities.length === 0 ? (
          <p className="py-3 text-inv-xs font-medium text-mobile-tab-text">{loading ? 'Loading recent stock movement...' : 'No stock transactions recorded yet.'}</p>
        ) : (
          activities.map((activity) => <MobileLogCard key={activity.id} activity={activity} />)
        )}
      </section>
    </>
  );
}
