import { Navigate, type RouteObject } from 'react-router';
import { AdminLayout } from './AdminLayout';
import { ADMIN_ROUTES, hotlinesPath } from '../../routes';
import { HotlinesPage } from '../hotlines/HotlinesPage';
import { FirstAidRoute } from '../info-center/FirstAidRoute';
import { InfoCenterDashboard } from '../info-center/InfoCenterDashboard';
import { InfoCenterLayout } from '../info-center/InfoCenterLayout';
import { InfoGuideRoute } from '../info-center/InfoGuideRoute';
import { RecordsPage } from '../records/RecordsPage';
import { AccountSettingsPage } from '../account/AccountSettingsPage';
import { EditProfilePage } from '../account/EditProfilePage';
import { AccountEditorPage } from './accounts/AccountEditorPage';
import { AdminDashboardPage } from './dashboard/AdminDashboardPage';
import { AdminEvacuationPage } from './evacuation/AdminEvacuationPage';
import { AdminIncidentReportPage } from './incident-report/AdminIncidentReportPage';
import { AdminQueuePage } from './queue/AdminQueuePage';
import { InventoryLayout } from './inventory/InventoryLayout';
import { InventoryDashboardPage } from './inventory/InventoryDashboardPage';
import { InventoryBundlesPage } from './inventory/InventoryBundlesPage';
import { InventoryItemsPage } from './inventory/InventoryItemsPage';
import { InventoryLogPage } from './inventory/InventoryLogPage';

/** The Information Center's index route draws no panel over the dashboard (an element keeps React Router from warning). */
const NO_PANEL = <></>;

/** Every admin screen, under /admin with the admin layout. */
export const adminRoutes: RouteObject = {
  path: ADMIN_ROUTES.root,
  element: <AdminLayout />,
  children: [
    { index: true, element: <Navigate to={ADMIN_ROUTES.dashboard} replace /> },
    // One route for every admin dashboard view so the page stays mounted under its overlays.
    { path: `${ADMIN_ROUTES.dashboard}/*`, element: <AdminDashboardPage /> },
    // Admin top bar pages live in this folder: Home (dashboard), Evacuation Plans, Incident Report, Inventory.
    { path: ADMIN_ROUTES.evacuation, element: <AdminEvacuationPage /> },
    // Not in the admin top bar: shared public pages, shown in the admin layout.
    // AdminLayout's route base keeps their links under /admin.
    { path: ADMIN_ROUTES.records, element: <RecordsPage /> },
    // Admin Queue: Relief Goods Distribution (Figma 895:5101), replaces the public Queue page here.
    { path: ADMIN_ROUTES.queue, element: <AdminQueuePage /> },
    // Admin Incident Report (Figma 1503:9189): ticket list with View Report, no New Report tab.
    // Shared by the during- and after-typhoon views; old step paths fall back to the list.
    { path: ADMIN_ROUTES.incidentReport, element: <AdminIncidentReportPage /> },
    { path: `${ADMIN_ROUTES.incidentReport}/*`, element: <Navigate to={ADMIN_ROUTES.incidentReport} replace /> },
    { path: ADMIN_ROUTES.hotlines, element: <Navigate to={`${ADMIN_ROUTES.root}${hotlinesPath('police')}`} replace /> },
    { path: `${ADMIN_ROUTES.hotlines}/:agency`, element: <HotlinesPage /> },
    {
      path: ADMIN_ROUTES.infoCenter,
      element: <InfoCenterLayout />,
      children: [
        {
          element: <InfoCenterDashboard />,
          children: [{ index: true, element: NO_PANEL }, { path: 'first-aid/:aid', element: <FirstAidRoute /> }],
        },
        { path: ':topic', element: <InfoGuideRoute /> },
      ],
    },
    {
      path: ADMIN_ROUTES.inventory,
      element: <InventoryLayout />,
      children: [
        { index: true, element: <Navigate to={ADMIN_ROUTES.inventoryDashboard} replace /> },
        { path: ADMIN_ROUTES.inventoryDashboard, element: <InventoryDashboardPage /> },
        { path: ADMIN_ROUTES.inventoryItems, element: <InventoryItemsPage /> },
        { path: ADMIN_ROUTES.inventoryBundles, element: <InventoryBundlesPage /> },
        { path: ADMIN_ROUTES.inventoryLog, element: <InventoryLogPage /> },
        { path: '*', element: <Navigate to={ADMIN_ROUTES.inventoryDashboard} replace /> },
      ],
    },
    { path: ADMIN_ROUTES.accounts, element: <AccountEditorPage /> },
    // Profile menu pages (the circular icon in the top bar).
    { path: ADMIN_ROUTES.editProfile, element: <EditProfilePage /> },
    { path: ADMIN_ROUTES.accountSettings, element: <AccountSettingsPage /> },
    { path: '*', element: <Navigate to={ADMIN_ROUTES.dashboard} replace /> },
  ],
};
