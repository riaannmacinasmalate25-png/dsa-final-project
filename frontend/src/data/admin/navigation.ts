import homeIcon from '../../assets/sidebar/home.svg';
import evacuationIcon from '../../assets/sidebar/evacuation.png';
import recordsIcon from '../../assets/sidebar/records.png';
import incidentReportIcon from '../../assets/sidebar/incident-report.png';
import infoCenterIcon from '../../assets/sidebar/info-center.png';
import inventoryIcon from '../../assets/sidebar/inventory.png';
import reliefIcon from '../../assets/queue/relief-box.svg';
import publicViewIcon from '../../assets/sidebar/public-view.svg';
import type { NavItem } from '../navigation';
import { ADMIN_ROUTES, ROUTES } from '../../routes';

/**
 * Admin sidebar items in Figma order (Desktop - Admin, Sidebar component set, node 895:7532).
 * Same items and icon slots as the public sidebar, plus Inventory and Relief Distribution.
 */
export const ADMIN_NAV_ITEMS: readonly NavItem[] = [
  { label: 'Home', to: ADMIN_ROUTES.dashboard, icon: homeIcon, iconClass: 'size-13 ml-2' },
  { label: 'Evacuation Plans', to: ADMIN_ROUTES.evacuation, icon: evacuationIcon, iconClass: 'h-10 w-10.25 ml-3.5' },
  { label: 'Historical Records', to: ADMIN_ROUTES.records, icon: recordsIcon, iconClass: 'h-10.5 w-10 ml-3.75' },
  { label: 'Incident Report', to: ADMIN_ROUTES.incidentReport, icon: incidentReportIcon, iconClass: 'size-10.75 ml-3.75' },
  { label: 'Information Center', to: ADMIN_ROUTES.infoCenter, icon: infoCenterIcon, iconClass: 'size-12.5 ml-2.5' },
  // Figma ICON "Inventory / Collapsed": 50px icon inset 10px in its 70px slot.
  { label: 'Inventory', to: ADMIN_ROUTES.inventory, icon: inventoryIcon, iconClass: 'size-12.5 ml-2.5' },
  // Relief goods distribution (the admin queue). "Relief Goods Distribution" is too wide for the expanded sidebar.
  { label: 'Relief Distribution', to: ADMIN_ROUTES.queue, icon: reliefIcon, iconClass: 'size-10.5 ml-3.75' },
  { label: 'Account Manager', to: ADMIN_ROUTES.accounts, icon: recordsIcon, iconClass: 'h-10.5 w-10 ml-3.75' },
  // Back to the public dashboard, mirroring the public sidebar's Admin item.
  { label: 'Public View', to: ROUTES.dashboard, icon: publicViewIcon, iconClass: 'size-11 ml-3.5' },
];
