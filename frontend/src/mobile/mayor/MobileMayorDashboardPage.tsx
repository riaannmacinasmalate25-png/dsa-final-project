import { useState } from 'react';
import deployedIllustration from '../../assets/admin/dashboard/deployed.svg';
import lowStockIllustration from '../../assets/admin/dashboard/low-stock.svg';
import readyBundlesIllustration from '../../assets/admin/dashboard/ready-bundles.svg';
import totalItemsIllustration from '../../assets/admin/dashboard/total-items.svg';
import { EVACUATION_CENTERS, type EvacuationCenterRelief } from '../../data/mayor/dashboard';
import { formatNumber } from '../../features/mayor/format';
import { useMayorDashboard } from '../../features/mayor/useMayorDashboard';
import { MobilePurokSheet } from './MobilePurokSheet';
import { MobileReliefReceivedCard } from './MobileReliefReceivedCard';
import { MobileShortfallsCard } from './MobileShortfallsCard';

/**
 * Mayor's Command Center on mobile: the desktop dashboard (MayorDashboardPage) for 375–430px screens.
 * Same data hook and read-only content: the four inventory cards as a 2 × 2 grid, What's lacking as
 * item cards, Relief received, and each purok's details in a bottom sheet.
 */
export function MobileMayorDashboardPage() {
  const data = useMayorDashboard();
  const centers = EVACUATION_CENTERS;
  const [openCenter, setOpenCenter] = useState<EvacuationCenterRelief | null>(null);

  const activeDispatches = data.dispatches.filter((d) => d.stage !== 'delivered');
  const evacuees = centers.reduce((sum, c) => sum + c.registered, 0);

  // The mobile Inventory dashboard's card look, with the desktop Mayor dashboard's figures and notes.
  const stats = [
    { key: 'total', label: 'Total Items', value: data.overview.total, note: '↑ In catalog', noteClass: 'text-inv-in-ink', illustration: totalItemsIllustration },
    { key: 'ready', label: 'Ready Bundles', value: data.overview.ready, note: 'For deployment', noteClass: 'text-mobile-tab-text', illustration: readyBundlesIllustration },
    { key: 'low', label: 'Low Stock Alert', value: data.overview.lowStock, note: 'Needs attention', noteClass: 'text-inv-low-ink', illustration: lowStockIllustration },
    { key: 'units', label: 'Total Stock Units', value: data.overview.stockUnits, note: 'Units on hand', noteClass: 'text-inv-link', illustration: deployedIllustration },
  ];

  return (
    <div className="flex flex-1 flex-col bg-inv-page">
      <header className="px-4 flex flex-col gap-0.5 pt-5 pb-3">
        <p className="text-mobile-tab-text m-type-section-header">MAYOR&apos;S COMMAND CENTER</p>
        <h1 className="text-navy m-type-page-title">Good day, Mayor!</h1>
        <p className="text-muted m-type-subtitle">Legazpi City DRRM · Relief inventory, dispatch and distribution</p>
      </header>

      <div className="px-4 flex flex-col gap-4 pb-8">
        {data.error && !data.live && (
          <p role="status" className="rounded-card border border-mayor-warning/50 bg-mayor-note px-3 py-2 font-semibold text-mayor-note-ink m-type-label">
            Inventory backend offline ({data.error}). Showing the sample figures from the design until it is reachable.
          </p>
        )}

        <ul aria-label="Inventory overview" className="grid grid-cols-2 gap-2">
          {stats.map((stat) => (
            <li key={stat.key} className="flex flex-col gap-1.25 rounded-[14px] border border-mobile-tab-border bg-white p-2.5">
              <p className="text-inv-xs font-semibold text-mobile-tab-text">{stat.label}</p>
              <p className="flex items-center gap-0.5">
                <span className="flex-1 text-inv-ink tabular-nums m-type-kpi-value">{formatNumber(stat.value)}</span>
                <img src={stat.illustration} alt="" className="h-7.5 w-8.5 object-contain" />
              </p>
              <p className={`text-inv-2xs font-semibold ${stat.noteClass}`}>{stat.note}</p>
            </li>
          ))}
        </ul>

        <MobileShortfallsCard rows={data.shortfalls} totalEvacuees={evacuees} />

        <MobileReliefReceivedCard centers={centers} onOpenCenter={setOpenCenter} />
      </div>

      {openCenter && (
        <MobilePurokSheet
          center={openCenter}
          inTransit={activeDispatches.filter((d) => d.centerId === openCenter.id)}
          onClose={() => setOpenCenter(null)}
        />
      )}
    </div>
  );
}
