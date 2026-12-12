/** Route paths, defined once so links and the router stay in sync. */
export const ROUTES = {
  dashboard: '/dashboard',
  /** Main Dashboard - After Typhoon, the event-dependent entry screen. */
  dashboardTyphoon: '/dashboard/typhoon',
  dashboardDuringTyphoon: '/dashboard/during-typhoon',
  /** After a typhoon, before households register: the Register Now banner. */
  dashboardNoRegistry: '/dashboard/typhoon-no-registry',
  evacuation: '/evacuation-plans',
  records: '/historical-records',
  incidentReport: '/incident-report',
  trackStatus: '/incident-report/track-status',
  hotlines: '/hotlines',
  infoCenter: '/information-center',
  queue: '/queue',
  /** Log in from the top nav (Figma SINAG / Sign In). */
  signIn: '/sign-in',
  register: '/register',
  editProfile: '/account/profile',
  accountSettings: '/account/settings',
} as const;

/**
 * Overlays that open over either dashboard, under that dashboard's own path:
 * /dashboard/demographics or /dashboard/typhoon/demographics, and so on.
 */
export const dashboardOverlayPath = (base: string, overlay: 'demographics' | 'barangay-map') => `${base}/${overlay}`;

export type HotlineAgency = 'police' | 'medical' | 'fire' | 'rescue' | 'barangay';

/** /hotlines/police, /hotlines/medical, ... */
export const hotlinesPath = (agency: HotlineAgency) => `${ROUTES.hotlines}/${agency}`;

export type InfoTopic = 'typhoon' | 'volcanic' | 'landslide' | 'flood' | 'earthquake' | 'fire';

/** /information-center/typhoon, /information-center/flood, ... */
export const infoGuidePath = (topic: InfoTopic) => `${ROUTES.infoCenter}/${topic}`;

export type FirstAidId = 'wounded-bleeding' | 'hands-only-cpr' | 'choking' | 'bone-fracture-sprains' | 'thermal-burns';

/** /information-center/first-aid/choking, ... */
export const firstAidPath = (id: FirstAidId) => `${ROUTES.infoCenter}/first-aid/${id}`;

/** Admin route paths (Desktop - Admin page). Every admin route starts with /admin. */
export const ADMIN_ROUTES = {
  root: '/admin',
  dashboard: '/admin/dashboard',
  /** Admin Dashboard - After Typhoon. */
  dashboardTyphoon: '/admin/dashboard/typhoon',
  dashboardDuringTyphoon: '/admin/dashboard/during-typhoon',
  dashboardNoRegistry: '/admin/dashboard/typhoon-no-registry',
  evacuation: '/admin/evacuation-plans',
  records: '/admin/historical-records',
  /** Reached from the after-typhoon dashboard's Now Serving arrow. */
  queue: '/admin/queue',
  incidentReport: '/admin/incident-report',
  infoCenter: '/admin/information-center',
  /** Reached from the Information Center's See More Hotlines. */
  hotlines: '/admin/hotlines',
  inventory: '/admin/inventory',
  inventoryDashboard: '/admin/inventory/dashboard',
  inventoryItems: '/admin/inventory/items',
  inventoryBundles: '/admin/inventory/bundles',
  inventoryLog: '/admin/inventory/log',
  /** Account Editor: make, monitor and edit every account. */
  accounts: '/admin/accounts',
  /** Profile menu pages, opened from the circular icon in the logged-in top bar. */
  editProfile: '/admin/account/profile',
  accountSettings: '/admin/account/settings',
} as const;

/** Search param on the admin Incident Report page that names the report whose panel is open. */
export const REPORT_PARAM = 'report';

/** Admin Incident Report with one ticket's View Report panel open (linked from the dashboard Incidents). */
export const adminReportPath = (ticketId: string) => `${ADMIN_ROUTES.incidentReport}?${REPORT_PARAM}=${ticketId}`;

/**
 * Mayor's Command Center (Figma 282:2832): its own area and layout, separate from the
 * public pages and from /admin. Reached at /mayor until the sign-in picks a role.
 */
export const MAYOR_ROUTES = {
  root: '/mayor',
  dashboard: '/mayor/dashboard',
  /** The Mayor's own copies of the staff pages, so the Mayor top bar stays on screen. */
  incidentReport: '/mayor/incident-report',
  inventory: '/mayor/inventory',
  inventoryDashboard: '/mayor/inventory/dashboard',
  inventoryItems: '/mayor/inventory/items',
  inventoryBundles: '/mayor/inventory/bundles',
  inventoryLog: '/mayor/inventory/log',
  /** Profile menu pages, opened from the circular icon in the Mayor top bar. */
  editProfile: '/mayor/account/profile',
  accountSettings: '/mayor/account/settings',
} as const;

/** Edit Profile and Account Settings paths of one signed-in view (admin or Mayor). */
export interface AccountRoutes {
  dashboard: string;
  editProfile: string;
  accountSettings: string;
}
