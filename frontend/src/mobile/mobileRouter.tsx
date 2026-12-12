import { Navigate, createBrowserRouter } from 'react-router';
import { ADMIN_ROUTES, MAYOR_ROUTES, ROUTES, hotlinesPath } from '../routes';
import { MobileAuthPage } from './features/auth/MobileAuthPage';
import { RequireSession } from '../features/auth/RequireSession';
import { AccountSettingsPage } from '../features/account/AccountSettingsPage';
import { AccountEditorPage } from '../features/admin/accounts/AccountEditorPage';
import { EditProfilePage } from '../features/account/EditProfilePage';
import { MobileLayout } from './layouts/MobileLayout';
import { MobileDashboardPage } from './features/dashboard/MobileDashboardPage';
import { MobileEvacuationPage } from './features/evacuation/MobileEvacuationPage';
import { MobileHotlinesPage } from './features/hotlines/MobileHotlinesPage';
import { MobileIncidentReportLayout } from './features/incident-report/MobileIncidentReportLayout';
import { MobileReportStepRoute } from './features/incident-report/MobileReportStepRoute';
import { MobileTrackStatusPage } from './features/incident-report/track/MobileTrackStatusPage';
import { MobileRecordsPage } from './features/records/MobileRecordsPage';
import { MobileQueuePage } from './features/queue/MobileQueuePage';
import { MobileFirstAidRoute } from './features/info-center/MobileFirstAidRoute';
import { MobileInfoCenterHome } from './features/info-center/MobileInfoCenterHome';
import { MobileInfoCenterLayout } from './features/info-center/MobileInfoCenterLayout';
import { MobileDisasterGuideRoute } from './features/info-center/MobileDisasterGuidePage';
import { MOBILE_ADMIN_NAV } from './data/mobileAdminNavigation';
import { MobileAdminDashboardPage } from './admin/dashboard/MobileAdminDashboardPage';
import { MobileAdminEvacuationPage } from './admin/evacuation/MobileAdminEvacuationPage';
import { MobileAdminIncidentReportPage } from './admin/incident-report/MobileAdminIncidentReportPage';
import { MobileAdminQueuePage } from './admin/queue/MobileAdminQueuePage';
import { MobileInventoryLayout } from './admin/inventory/MobileInventoryLayout';
import { MobileInventoryDashboardPage } from './admin/inventory/MobileInventoryDashboardPage';
import { MobileInventoryItemsPage } from './admin/inventory/MobileInventoryItemsPage';
import { MobileInventoryBundlesPage } from './admin/inventory/MobileInventoryBundlesPage';
import { MobileInventoryLogPage } from './admin/inventory/MobileInventoryLogPage';
import { MOBILE_MAYOR_NAV, MAYOR_INVENTORY_TABS } from './data/mobileMayorNavigation';
import { MobileMayorDashboardPage } from './mayor/MobileMayorDashboardPage';

/** The Information Center's index route draws no panel over the dashboard (an element keeps React Router from warning). */
const NO_PANEL = <></>;

/**
 * Mobile routes use the same paths as the desktop view, so a link or a resize keeps the page.
 */
export function createMobileRouter() {
  return createBrowserRouter([
    {
      // Admin screens: the public mobile shell with the admin menu. Shared pages read the /admin base.
      path: ADMIN_ROUTES.root,
      // Admin only, as on desktop: logged out it opens Sign In and comes back here afterwards.
      element: (
        <RequireSession roles={['ADMIN']}>
          <MobileLayout nav={MOBILE_ADMIN_NAV} routeBase={ADMIN_ROUTES.root} />
        </RequireSession>
      ),
      children: [
        { index: true, element: <Navigate to={ADMIN_ROUTES.dashboard} replace /> },
        { path: `${ADMIN_ROUTES.dashboard}/*`, element: <MobileAdminDashboardPage /> },
        { path: ADMIN_ROUTES.evacuation, element: <MobileAdminEvacuationPage /> },
        { path: ADMIN_ROUTES.records, element: <MobileRecordsPage /> },
        { path: ADMIN_ROUTES.hotlines, element: <Navigate to={`${ADMIN_ROUTES.hotlines}/police`} replace /> },
        { path: `${ADMIN_ROUTES.hotlines}/:agency`, element: <MobileHotlinesPage /> },
        {
          path: ADMIN_ROUTES.infoCenter,
          element: <MobileInfoCenterLayout />,
          children: [
            {
              element: <MobileInfoCenterHome />,
              children: [{ index: true, element: NO_PANEL }, { path: 'first-aid/:aid', element: <MobileFirstAidRoute /> }],
            },
            { path: ':topic', element: <MobileDisasterGuideRoute /> },
          ],
        },
        { path: ADMIN_ROUTES.queue, element: <MobileAdminQueuePage /> },
        { path: ADMIN_ROUTES.incidentReport, element: <MobileAdminIncidentReportPage /> },
        { path: `${ADMIN_ROUTES.incidentReport}/*`, element: <Navigate to={ADMIN_ROUTES.incidentReport} replace /> },
        {
          path: ADMIN_ROUTES.inventory,
          element: <MobileInventoryLayout />,
          children: [
            { index: true, element: <Navigate to={ADMIN_ROUTES.inventoryDashboard} replace /> },
            { path: ADMIN_ROUTES.inventoryDashboard, element: <MobileInventoryDashboardPage /> },
            { path: ADMIN_ROUTES.inventoryItems, element: <MobileInventoryItemsPage /> },
            { path: ADMIN_ROUTES.inventoryBundles, element: <MobileInventoryBundlesPage /> },
            { path: ADMIN_ROUTES.inventoryLog, element: <MobileInventoryLogPage /> },
            { path: '*', element: <Navigate to={ADMIN_ROUTES.inventoryDashboard} replace /> },
          ],
        },
        // Profile menu pages (the circular icon in the top bar).
        { path: ADMIN_ROUTES.accounts, element: <AccountEditorPage /> },
        { path: ADMIN_ROUTES.editProfile, element: <EditProfilePage /> },
        { path: ADMIN_ROUTES.accountSettings, element: <AccountSettingsPage /> },
        { path: '*', element: <Navigate to={ADMIN_ROUTES.dashboard} replace /> },
      ],
    },
    {
      // The Mayor's Command Center on mobile: the Mayor menu (Home, Incident Report, Inventory) and the
      // same /mayor paths as desktop. Read-only like desktop: the shared admin screens get readOnly.
      path: MAYOR_ROUTES.root,
      element: (
        <RequireSession roles={['ADMIN', 'MAYOR']}>
          <MobileLayout nav={MOBILE_MAYOR_NAV} routeBase={MAYOR_ROUTES.root} />
        </RequireSession>
      ),
      children: [
        { index: true, element: <Navigate to={MAYOR_ROUTES.dashboard} replace /> },
        { path: MAYOR_ROUTES.dashboard, element: <MobileMayorDashboardPage /> },
        { path: MAYOR_ROUTES.incidentReport, element: <MobileAdminIncidentReportPage readOnly /> },
        { path: `${MAYOR_ROUTES.incidentReport}/*`, element: <Navigate to={MAYOR_ROUTES.incidentReport} replace /> },
        {
          path: MAYOR_ROUTES.inventory,
          element: <MobileInventoryLayout tabs={MAYOR_INVENTORY_TABS} />,
          children: [
            { index: true, element: <Navigate to={MAYOR_ROUTES.inventoryDashboard} replace /> },
            { path: MAYOR_ROUTES.inventoryDashboard, element: <MobileInventoryDashboardPage greetName="Mayor" /> },
            { path: MAYOR_ROUTES.inventoryItems, element: <MobileInventoryItemsPage readOnly itemsPath={MAYOR_ROUTES.inventoryItems} /> },
            { path: MAYOR_ROUTES.inventoryBundles, element: <MobileInventoryBundlesPage readOnly /> },
            { path: MAYOR_ROUTES.inventoryLog, element: <MobileInventoryLogPage /> },
            { path: '*', element: <Navigate to={MAYOR_ROUTES.inventoryDashboard} replace /> },
          ],
        },
        { path: MAYOR_ROUTES.editProfile, element: <EditProfilePage /> },
        { path: MAYOR_ROUTES.accountSettings, element: <AccountSettingsPage /> },
        { path: '*', element: <Navigate to={MAYOR_ROUTES.dashboard} replace /> },
      ],
    },
    // Sign In and Registration: full screen, outside the top-bar layout, with the desktop forms.
    { path: ROUTES.signIn, element: <MobileAuthPage mode="sign-in" /> },
    { path: ROUTES.register, element: <MobileAuthPage mode="register" /> },
    {
      element: <MobileLayout />,
      children: [
        { index: true, element: <Navigate to={ROUTES.dashboard} replace /> },
        { path: `${ROUTES.dashboard}/*`, element: <MobileDashboardPage /> },
        { path: ROUTES.evacuation, element: <MobileEvacuationPage /> },
        { path: ROUTES.records, element: <MobileRecordsPage /> },
        {
          path: ROUTES.incidentReport,
          element: <MobileIncidentReportLayout />,
          children: [
            { index: true, element: <Navigate to="1" replace /> },
            { path: 'track-status', element: <MobileTrackStatusPage /> },
            { path: ':step', element: <MobileReportStepRoute /> },
          ],
        },
        { path: ROUTES.hotlines, element: <Navigate to={hotlinesPath('police')} replace /> },
        { path: `${ROUTES.hotlines}/:agency`, element: <MobileHotlinesPage /> },
        {
          path: ROUTES.infoCenter,
          element: <MobileInfoCenterLayout />,
          children: [
            {
              // The home page stays rendered under each first-aid popup.
              element: <MobileInfoCenterHome />,
              children: [{ index: true, element: NO_PANEL }, { path: 'first-aid/:aid', element: <MobileFirstAidRoute /> }],
            },
            { path: ':topic', element: <MobileDisasterGuideRoute /> },
          ],
        },
        { path: ROUTES.queue, element: <MobileQueuePage /> },
        {
          path: ROUTES.editProfile,
          element: (
            <RequireSession>
              <EditProfilePage />
            </RequireSession>
          ),
        },
        {
          path: ROUTES.accountSettings,
          element: (
            <RequireSession>
              <AccountSettingsPage />
            </RequireSession>
          ),
        },
        { path: '*', element: <Navigate to={ROUTES.dashboard} replace /> },
      ],
    },
  ]);
}
