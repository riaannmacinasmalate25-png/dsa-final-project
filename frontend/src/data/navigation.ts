import homeIcon from '../assets/sidebar/home.svg';
import evacuationIcon from '../assets/sidebar/evacuation.png';
import recordsIcon from '../assets/sidebar/records.png';
import incidentReportIcon from '../assets/sidebar/incident-report.png';
import infoCenterIcon from '../assets/sidebar/info-center.png';
import adminIcon from '../assets/sidebar/admin.svg';
import { ADMIN_ROUTES, MAYOR_ROUTES, ROUTES, infoGuidePath } from '../routes';
import { GUIDE_MENU } from './informationCenter';

export interface NavItem {
  label: string;
  to: string;
  icon: string;
  /** Size and offset of the icon inside its 70px slot, from the Figma ICON 1-10 components. */
  iconClass: string;
}

/** Sidebar items in Figma order (Sidebar component set, node 580:1038). */
export const NAV_ITEMS: readonly NavItem[] = [
  { label: 'Home', to: ROUTES.dashboard, icon: homeIcon, iconClass: 'size-13 ml-2' },
  { label: 'Evacuation Plans', to: ROUTES.evacuation, icon: evacuationIcon, iconClass: 'h-10 w-10.25 ml-3.5' },
  { label: 'Historical Records', to: ROUTES.records, icon: recordsIcon, iconClass: 'h-10.5 w-10 ml-3.75' },
  { label: 'Incident Report', to: ROUTES.incidentReport, icon: incidentReportIcon, iconClass: 'size-10.75 ml-3.75' },
  { label: 'Information Center', to: ROUTES.infoCenter, icon: infoCenterIcon, iconClass: 'size-12.5 ml-2.5' },
  // Not in Figma: the way into the admin dashboard. Editing there still needs the admin sign-in.
  { label: 'Admin', to: ADMIN_ROUTES.dashboard, icon: adminIcon, iconClass: 'size-11 ml-3.5' },
];

export interface TopNavLink {
  label: string;
  to: string;
}

/** Top navigation links in Figma order (Desktop frames, node 2066:18640). Incident Report and Information Center are menus. */
export const TOP_NAV_LINKS: readonly TopNavLink[] = [
  { label: 'Home', to: ROUTES.dashboard },
  { label: 'Evacuation Plans', to: ROUTES.evacuation },
  { label: 'Historical Records', to: ROUTES.records },
];

/** Items under "Incident Report ⌄" (replaces the New Report / Track Status tabs on the page). */
export const INCIDENT_REPORT_MENU: readonly TopNavLink[] = [
  { label: 'New Report', to: `${ROUTES.incidentReport}/1` },
  { label: 'Track Status', to: ROUTES.trackStatus },
];

/** Items under "Information Center ⌄": Overview, then the Disaster Guidelines pages (replaces the header dropdown). */
export const INFO_CENTER_MENU: readonly TopNavLink[] = [
  { label: 'Overview', to: ROUTES.infoCenter },
  ...GUIDE_MENU.map((guide) => ({ label: guide.label, to: infoGuidePath(guide.key) })),
];

/**
 * Admin top bar links (Figma 2370:7471), Kath's list of 11 Dec: Home (the admin dashboard),
 * Evacuation Plans and Incident Report, then the Inventory menu (drawn by AdminTopNav).
 */
export const ADMIN_TOP_NAV_LINKS: readonly TopNavLink[] = [
  { label: 'Home', to: ADMIN_ROUTES.dashboard },
  { label: 'Evacuation Plans', to: ADMIN_ROUTES.evacuation },
  { label: 'Incident Report', to: ADMIN_ROUTES.incidentReport },
  { label: 'Relief Distribution', to: ADMIN_ROUTES.queue },
  { label: 'Account Manager', to: ADMIN_ROUTES.accounts },
];

/** "Inventory ⌄" in the admin top bar, named after the four Inventory frames' titles. */
export const INVENTORY_MENU: readonly TopNavLink[] = [
  { label: 'Overview', to: ADMIN_ROUTES.inventoryDashboard },
  { label: 'Inventory Items', to: ADMIN_ROUTES.inventoryItems },
  { label: 'Bundles', to: ADMIN_ROUTES.inventoryBundles },
  { label: 'Stock Movement', to: ADMIN_ROUTES.inventoryLog },
];

/**
 * Mayor top bar links, Kath's list of 11 Dec. Every link stays under /mayor: Home is the Mayor
 * dashboard, Incident Report and the Inventory menu (drawn by MayorTopNav) open the Mayor's own copies in features/mayor.
 * (They used to point at /admin, which swapped the Mayor bar for the admin bar.)
 */
export const MAYOR_TOP_NAV_LINKS: readonly TopNavLink[] = [
  { label: 'Home', to: MAYOR_ROUTES.dashboard },
  { label: 'Incident Report', to: MAYOR_ROUTES.incidentReport },
];

/** "Inventory ⌄" in the Mayor top bar: the same four pages as the admin menu, under /mayor. */
export const MAYOR_INVENTORY_MENU: readonly TopNavLink[] = [
  { label: 'Overview', to: MAYOR_ROUTES.inventoryDashboard },
  { label: 'Inventory Items', to: MAYOR_ROUTES.inventoryItems },
  { label: 'Bundles', to: MAYOR_ROUTES.inventoryBundles },
  { label: 'Stock Movement', to: MAYOR_ROUTES.inventoryLog },
];
