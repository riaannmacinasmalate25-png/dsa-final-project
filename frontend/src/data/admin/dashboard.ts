import totalItemsIllustration from '../../assets/admin/dashboard/total-items.svg';
import readyBundlesIllustration from '../../assets/admin/dashboard/ready-bundles.svg';
import lowStockIllustration from '../../assets/admin/dashboard/low-stock.svg';
import deployedIllustration from '../../assets/admin/dashboard/deployed.svg';
import foodPackIcon from '../../assets/admin/dashboard/food-pack.svg';
import firstAidKitIcon from '../../assets/admin/dashboard/first-aid-kit.svg';

/** Mock data for the Admin Dashboard (Figma Desktop - Admin, 895:17480). */

export interface InventoryStat {
  key: 'total' | 'ready' | 'low-stock' | 'stock-units';
  label: string;
  value: number;
  illustration: string;
}

export const INVENTORY_STATS: readonly InventoryStat[] = [
  { key: 'total', label: 'Total Items', value: 0, illustration: totalItemsIllustration },
  { key: 'ready', label: 'Ready Bundles', value: 0, illustration: readyBundlesIllustration },
  { key: 'low-stock', label: 'Low Stock Alert', value: 0, illustration: lowStockIllustration },
  // Same figure and name as the Inventory Dashboard's fourth card: all units on hand.
  { key: 'stock-units', label: 'Total Stock Units', value: 0, illustration: deployedIllustration },
];

type IncidentType = 'crime' | 'fire' | 'flooding';

export interface IncidentReportSummary {
  id: string;
  /** The matching ticket on the admin Incident Report page (View Report opens it). */
  ticketId: string;
  type: IncidentType;
  reporter: string;
  location: string;
  preview: string;
  timeAgo: string;
  /** Shown when the card is expanded. */
  contact: string;
  /** "Details From Reporter", shown when the card is expanded. */
  details: string;
}

/** Incident cards as shown in the design, text kept verbatim. */
export const RECENT_INCIDENTS: readonly IncidentReportSummary[] = [
  {
    id: 'inc-1',
    ticketId: 'BRGY-2026-090',
    type: 'crime',
    reporter: 'Maria Santos',
    location: 'Barangay 1 (Poblacion), Bacacay',
    preview: 'ninakaw wallet ko. papatayin ako ni mam...',
    timeAgo: '1 min ago',
    contact: '0909-090-0909',
    details: 'ninakaw wallet ko. papatayin ako ni mama. may dalawang naka motor. lorem ipsum lorem ipsum\nlorem ipsum lorem ipsumlorem ipsumlorem ipsumlorem ipsumlorem ipsumlorem ipsumlorem ipsumlorem ipsumlorem ipsumlorem ipsumlorem ipsumlorem ipsumlorem ipsumlorem ipsumlorem ipsumlorem ipsumlorem ipsumlorem ipsumlorem',
  },
  {
    id: 'inc-2',
    ticketId: 'BRGY-2026-089',
    type: 'fire',
    reporter: 'Santos Maria',
    location: 'Brgy. 1, Bacacay',
    preview: 'psumlorem ipsumlorem ipsumlorem ipsum.....',
    timeAgo: '1 hour ago',
    contact: '0909-090-0909',
    details: 'psumlorem ipsumlorem ipsumlorem ipsum......lorem ipsum lorem ipsum\nlorem ipsum lorem ipsumlorem ipsumlorem ipsumlorem ipsumlorem ipsumlorem ipsumlorem ipsumlorem ipsumlorem ipsumlorem ipsumlorem ipsumlorem ipsumlorem ipsumlorem ipsumlorem ipsumlorem ipsumlorem ipsumlorem',
  },
  {
    id: 'inc-3',
    ticketId: 'BRGY-2026-088',
    type: 'flooding',
    reporter: 'Maria Santos Santos',
    location: 'Barangay 1 (Poblacion), Bacacay',
    preview: 'ADGHAJHGFGGHHJHGHFHJJHGHipsumlorem...',
    timeAgo: '8 hour ago',
    contact: '0909-090-0909',
    details: 'ADGHAJHGFGGHHJHGHFHJJHGHipsumlorem... ipsum lorem ipsum\nlorem ipsum lorem ipsumlorem ipsumlorem ipsumlorem ipsumlorem ipsumlorem ipsumlorem ipsumlorem ipsumlorem ipsumlorem ipsumlorem ipsumlorem ipsumlorem ipsumlorem ipsumlorem ipsumlorem ipsumlorem ipsumlorem',
  },
];

export type StockCategoryKey = 'food' | 'medical' | 'rescue' | 'other';

export interface StockCategory {
  key: StockCategoryKey;
  label: string;
  /** Share of the bar, from the segment widths in the design (269 / 87 / 209 / 118 px). */
  share: number;
}

export const STOCK_CATEGORIES: readonly StockCategory[] = [
  { key: 'food', label: 'Food & Water', share: 269 },
  { key: 'medical', label: 'Medical', share: 87 },
  { key: 'rescue', label: 'Rescue Gear', share: 209 },
  { key: 'other', label: 'Others', share: 118 },
];

export const LOW_STOCK_ALERT = {
  title: '10 items are running low',
  detail: 'Family Food Pack and Water supplies require immediate restocking.',
} as const;

export interface StockActivity {
  id: string;
  item: string;
  time: string;
  detail: string;
  change: string;
  /** "out" is a dispatch (amber), "in" is a delivery received (green). */
  direction: 'out' | 'in';
  icon: string;
  /** Admin responsible for the movement, when known. */
  performedBy?: string;
}

export const LIVE_ACTIVITY: readonly StockActivity[] = [
  {
    id: 'act-1',
    item: 'Family Food Pack',
    time: 'Today, 10:40 AM',
    detail: 'Dispatched to Brgy. Rawis',
    change: '-50 boxes',
    direction: 'out',
    icon: foodPackIcon,
  },
  {
    id: 'act-2',
    item: 'Trauma First Aid Kits',
    time: 'Today, 10:40 AM',
    detail: 'Received from DOH Region V',
    change: '+12 Kits',
    direction: 'in',
    icon: firstAidKitIcon,
  },
];
