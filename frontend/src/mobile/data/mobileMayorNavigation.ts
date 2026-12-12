import homeIcon from '../../assets/sidebar/home.svg';
import incidentReportIcon from '../../assets/sidebar/incident-report.png';
import inventoryIcon from '../../assets/sidebar/inventory.png';
import { MAYOR_INVENTORY_MENU } from '../../data/navigation';
import { INVENTORY_TABS, type InventoryTab } from '../../data/admin/inventory';
import { ADMIN_ROUTES, MAYOR_ROUTES } from '../../routes';
import type { MobileNavEntry } from './mobileNavigation';

/**
 * Mayor mobile menu: the same three entries as the desktop Mayor top bar (Home, Incident Report,
 * Inventory ⌄ with Overview, Inventory Items, Bundles, Stock Movement), so the Mayor stays under /mayor.
 */
export const MOBILE_MAYOR_NAV: readonly MobileNavEntry[] = [
  { label: 'Home', to: MAYOR_ROUTES.dashboard, icon: homeIcon, iconClass: 'h-6.25 w-6.5 object-contain' },
  { label: 'Incident Report', to: MAYOR_ROUTES.incidentReport, icon: incidentReportIcon, iconClass: 'size-5.25' },
  {
    label: 'Inventory',
    to: MAYOR_ROUTES.inventory,
    icon: inventoryIcon,
    iconClass: 'size-6 object-contain',
    children: MAYOR_INVENTORY_MENU.map((link) => ({
      label: link.label,
      to: link.to,
      match: link.to === MAYOR_ROUTES.inventoryDashboard ? [MAYOR_ROUTES.inventory, link.to] : [link.to],
    })),
  },
];

/** The mobile Inventory tab bar (Dashboard, Items, Bundles, Log) with the Mayor's own paths. */
export const MAYOR_INVENTORY_TABS: readonly InventoryTab[] = INVENTORY_TABS.map((tab) => ({
  ...tab,
  to: `${MAYOR_ROUTES.root}${tab.to.slice(ADMIN_ROUTES.root.length)}`,
}));
