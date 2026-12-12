import { useCallback } from 'react';
import { PageHeader } from '../../../components/PageHeader';
import { useMatch, useNavigate } from 'react-router';
import { DemographicCards } from '../../dashboard/components/DemographicCards';
import { QueueBanner } from '../../dashboard/components/QueueBanner';
import { RegisterBanner } from '../../dashboard/components/RegisterBanner';
import { useDashboardBanner } from '../../dashboard/useDashboardBanner';
import { WeatherCard } from '../../dashboard/components/WeatherCard';
import { DemographicsModal } from '../../dashboard/components/demographics/DemographicsModal';
import { WeatherDetailsModal } from '../../dashboard/components/weather/WeatherDetailsModal';
import { useQueueStatus } from '../../queue/useQueue';
import { ADMIN_ROUTES, dashboardOverlayPath } from '../../../routes';
import { ActionLogPanel } from './components/ActionLogPanel';
import { AdminIncidentsPanel } from './components/AdminIncidentsPanel';
import { InventoryStatCard } from './components/InventoryStatCard';
import { StockDistributionPanel } from './components/StockDistributionPanel';
import { useInventoryStats } from './useInventoryStats';

/**
 * Both admin dashboards share this page, like the public dashboards:
 * - /admin/dashboard: Admin Dashboard - During Typhoon (895:17480) with the weather card.
 * - /admin/dashboard/typhoon: Admin Dashboard - After Typhoon (895:21713), Now Serving banner instead.
 *   The Queue page's Activate Relief Goods Banner switch shows it on /admin/dashboard too.
 * - /admin/dashboard/typhoon-no-registry: the Register Now banner (Figma 1907:22111).
 * Overlays reuse the public panels unchanged:
 * - …/demographics?view=…: demographics panel (983:9238).
 * - /admin/dashboard/during-typhoon: weather details panel (895:21963).
 * Adds inventory stats, detailed incidents and stock distribution in place of
 * hotlines, map and evacuation.
 */
export function AdminDashboardPage() {
  const navigate = useNavigate();
  const { base, banner } = useDashboardBanner(ADMIN_ROUTES);
  const queue = useQueueStatus();
  const inventoryStats = useInventoryStats();
  const duringTyphoon = useMatch(ADMIN_ROUTES.dashboardDuringTyphoon) !== null;
  const demographicsOpen = useMatch(dashboardOverlayPath(base, 'demographics')) !== null;
  const exitToDashboard = useCallback(() => navigate(base), [navigate, base]);

  return (
    <>
      <PageHeader
        title="ADMIN DASHBOARD"
        subtitle="Barangay 1, Bacacay BDRRMC · Demographics, inventory, incidents and stock distribution."
      />
      <div className="isolate flex flex-col gap-section page-canvas">
        <DemographicCards base={base} />
        {banner === 'register' && <RegisterBanner queueTo={ADMIN_ROUTES.queue} />}
        {banner === 'queue' && <QueueBanner status={queue.status} loading={queue.loading} queueTo={ADMIN_ROUTES.queue} />}
        {banner === 'weather' && <WeatherCard weatherTo={ADMIN_ROUTES.dashboardDuringTyphoon} heightClass="h-weather" />}
        <div className="grid grid-cols-4 gap-5.5">
          {inventoryStats.map((stat) => (
            <InventoryStatCard key={stat.key} stat={stat} />
          ))}
        </div>
        <div className="grid h-123.25 grid-cols-[443fr_777fr] gap-5.75">
          <AdminIncidentsPanel />
          <StockDistributionPanel />
        </div>
        <ActionLogPanel />
      </div>
      {duringTyphoon && <WeatherDetailsModal onExit={exitToDashboard} />}
      {demographicsOpen && <DemographicsModal onExit={exitToDashboard} editable />}
    </>
  );
}
