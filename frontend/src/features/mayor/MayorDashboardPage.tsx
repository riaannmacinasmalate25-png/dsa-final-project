import { useState } from 'react';
import deployedIllustration from '../../assets/admin/dashboard/deployed.svg';
import lowStockIllustration from '../../assets/admin/dashboard/low-stock.svg';
import readyBundlesIllustration from '../../assets/admin/dashboard/ready-bundles.svg';
import totalItemsIllustration from '../../assets/admin/dashboard/total-items.svg';
import { PageHeader } from '../../components/PageHeader';
import type { OverviewStat } from '../../data/admin/inventory';
import { EVACUATION_CENTERS, type EvacuationCenterRelief } from '../../data/mayor/dashboard';
import { OverviewStatCard } from '../admin/inventory/components/OverviewStatCard';
import { EvacuationCenterModal } from './components/MayorPopups';
import { ReliefReceivedCard } from './components/ReliefReceivedCard';
import { ShortfallsCard } from './components/ShortfallsCard';
import { useMayorDashboard } from './useMayorDashboard';

/**
 * Mayor's Command Center (Figma 282:2832): what's lacking in the inventory and relief received.
 * A read-only view: the Dispatch, Request restock, Dispatch & Tracking, Stock distribution and
 * Ready bundles parts of the design were taken out (Kath, 11 Dec).
 */
export function MayorDashboardPage() {
  const data = useMayorDashboard();
  const centers = EVACUATION_CENTERS;
  const [openCenter, setOpenCenter] = useState<EvacuationCenterRelief | null>(null);

  const activeDispatches = data.dispatches.filter((d) => d.stage !== 'delivered');
  const evacuees = centers.reduce((sum, c) => sum + c.registered, 0);

  /** The Inventory overview cards (Figma 2370:6126), with this dashboard's figures. */
  const stats: OverviewStat[] = [
    {
      key: 'total',
      label: 'Total Items',
      value: data.overview.total,
      note: 'In catalog',
      noteClass: 'text-trend-up',
      trendUp: true,
      illustration: totalItemsIllustration,
      illustrationClass: 'h-21.75 w-25',
    },
    {
      key: 'ready',
      label: 'Ready Bundles',
      value: data.overview.ready,
      note: 'For deployment',
      noteClass: 'text-ready-ink',
      illustration: readyBundlesIllustration,
      illustrationClass: 'h-17.5 w-22',
    },
    {
      key: 'low-stock',
      label: 'Low Stock Alert',
      value: data.overview.lowStock,
      note: 'Needs attention',
      noteClass: 'text-attention-ink',
      illustration: lowStockIllustration,
      illustrationClass: 'h-15.5 w-20',
    },
    {
      key: 'stock-units',
      label: 'Total Stock Units',
      value: data.overview.stockUnits,
      note: 'Units on hand',
      noteClass: 'text-deployed-ink',
      illustration: deployedIllustration,
      illustrationClass: 'h-20.5 w-24.25',
    },
  ];

  return (
    <div className="flex min-h-full flex-col bg-white">
      <PageHeader
        title="MAYOR'S COMMAND CENTER"
        subtitle="Legazpi City Disaster Risk Reduction & Management · Relief inventory, dispatch and distribution"
      />

      <div className="flex flex-col gap-section page-canvas">
        {data.error && !data.live && (
          <p role="status" className="rounded-card border border-mayor-warning/50 bg-mayor-note px-4 py-2.5 font-heading text-label font-semibold text-mayor-note-ink">
            Inventory backend offline ({data.error}). Showing the sample figures from the design until it is reachable.
          </p>
        )}

        {/* Same four cards as the Inventory overview (Kath, 11 Dec). */}
        <div className="grid grid-cols-4 gap-2.25">
          {stats.map((stat) => (
            <OverviewStatCard key={stat.key} stat={stat} />
          ))}
        </div>

        <ShortfallsCard rows={data.shortfalls} totalEvacuees={evacuees} />

        <ReliefReceivedCard centers={centers} onOpenCenter={setOpenCenter} />
      </div>

      {openCenter && (
        <EvacuationCenterModal
          center={openCenter}
          inTransit={activeDispatches.filter((d) => d.centerId === openCenter.id)}
          onClose={() => setOpenCenter(null)}
        />
      )}
    </div>
  );
}
