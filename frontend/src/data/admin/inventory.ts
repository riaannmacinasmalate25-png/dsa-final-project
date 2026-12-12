import dashboardIcon from '../../assets/admin/inventory/tab-dashboard.svg';
import itemsIcon from '../../assets/admin/inventory/tab-items.svg';
import bundlesIcon from '../../assets/admin/inventory/tab-bundles.svg';
import logIcon from '../../assets/admin/inventory/tab-log.svg';
import { ADMIN_ROUTES } from '../../routes';
import type { StockCategory, StockCategoryKey } from './dashboard';

/** Mock data for the admin Inventory screens (Figma Desktop - Admin, Inventory frames). */

export interface InventoryTab {
  label: string;
  to: string;
  icon: string;
}

/** Tabs shared by every Inventory page. */
export const INVENTORY_TABS: readonly InventoryTab[] = [
  { label: 'Dashboard', to: ADMIN_ROUTES.inventoryDashboard, icon: dashboardIcon },
  { label: 'Items', to: ADMIN_ROUTES.inventoryItems, icon: itemsIcon },
  { label: 'Bundles', to: ADMIN_ROUTES.inventoryBundles, icon: bundlesIcon },
  { label: 'Log', to: ADMIN_ROUTES.inventoryLog, icon: logIcon },
];

export interface OverviewStat {
  key: 'total' | 'ready' | 'low-stock' | 'stock-units';
  label: string;
  /** null while the numbers are loading (shown as "…" so it is never mistaken for 0). */
  value: number | null;
  note: string;
  /** Text color class of the note under the number. */
  noteClass: string;
  /** Show an up arrow before the note (month-over-month change). */
  trendUp?: boolean;
  illustration: string;
  /** Size of the illustration, from the Figma frame. */
  illustrationClass: string;
}

export interface StockShare extends StockCategory {
  percent: number;
}

/** A Stock Distribution segment on the desktop Inventory overview: the four main categories and Others. */
export type DistributionKey = 'food' | 'beverages' | 'medicine' | 'equipment' | 'other';

export interface DistributionShare extends Omit<StockShare, 'key'> {
  key: DistributionKey;
}

/* ---------- Items tab (Figma 895:17836 All, 895:17983 Food & Water) ---------- */

export type ItemCategoryFilter = 'all' | StockCategoryKey;

interface CategoryChip {
  key: ItemCategoryFilter;
  label: string;
}

/** Category chips above the items table, in design order. */
export const ITEM_CATEGORY_CHIPS: readonly CategoryChip[] = [
  { key: 'all', label: 'All' },
  { key: 'food', label: 'Food & Water' },
  { key: 'medical', label: 'Medical' },
  { key: 'rescue', label: 'Rescue Gear' },
  { key: 'other', label: 'Others' },
];

/* ---------- Item categories (Figma 2370:6267 Items, 2370:6011 Edit Item, 2370:5952 Add new item) ---------- */

/**
 * Backend item categories. The first seven are current; the rest are legacy values that older rows may
 * still carry (the backend moves them to a current category on startup).
 */
export type BackendCategoryKey =
  | 'FOOD'
  | 'BEVERAGES'
  | 'MEDICINE'
  | 'EQUIPMENT'
  | 'SHELTER_MATERIALS'
  | 'CLOTHING'
  | 'HYGIENE_SUPPLIES'
  | 'FOOD_AND_WATER'
  | 'MEDICAL'
  | 'MEDICAL_EQUIPMENT'
  | 'RESCUE_GEAR'
  | 'TOOLS'
  | 'EMERGENCY_EQUIPMENT'
  | 'OTHERS';

/** The Category picked in the item form, and the desktop Items tab chips: one per current backend category. */
export type ItemGroupKey = 'food' | 'beverages' | 'medicine' | 'equipment' | 'shelter' | 'clothing' | 'hygiene';

export interface ItemGroup {
  key: ItemGroupKey;
  label: string;
  /** The backend category. */
  backend: BackendCategoryKey;
  /** Listed under the Others ▾ chip (the backend's OTHERS chart group). */
  others: boolean;
}

export const ITEM_GROUPS: readonly ItemGroup[] = [
  { key: 'food', label: 'Food', backend: 'FOOD', others: false },
  { key: 'beverages', label: 'Beverages', backend: 'BEVERAGES', others: false },
  { key: 'medicine', label: 'Medicine', backend: 'MEDICINE', others: false },
  { key: 'equipment', label: 'Equipment', backend: 'EQUIPMENT', others: false },
  { key: 'shelter', label: 'Shelter Materials', backend: 'SHELTER_MATERIALS', others: true },
  { key: 'clothing', label: 'Clothing', backend: 'CLOTHING', others: true },
  { key: 'hygiene', label: 'Hygiene Supplies', backend: 'HYGIENE_SUPPLIES', others: true },
];

/** Items-tab filter: All or one category. */
export type ItemGroupFilter = 'all' | ItemGroupKey;

/** Chips in order (All, Food, Beverages, Medicine, Equipment, Others ▾). */
export const ITEM_GROUP_CHIPS: readonly { key: ItemGroupFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  ...ITEM_GROUPS.filter((group) => !group.others).map((group) => ({ key: group.key, label: group.label })),
];

/** Entries of the Others ▾ chip menu: Shelter Materials, Clothing, Hygiene Supplies. */
export const OTHERS_MENU: readonly { key: ItemGroupFilter; label: string }[] = ITEM_GROUPS.filter(
  (group) => group.others,
).map((group) => ({ key: group.key, label: group.label }));

/** Supplier suggestions in the item form (free text is allowed too). */
export const SUPPLIER_SUGGESTIONS: readonly string[] = ['Government', 'DSWD', 'DOH', 'Red Cross', 'Private donor', 'Procurement'];

/** The current category of an item; legacy categories map to where the backend moves them. */
export function itemGroupOf(category: string): ItemGroup {
  const current = ITEM_GROUPS.find((group) => group.backend === category);
  if (current) return current;
  const key: ItemGroupKey = category === 'FOOD_AND_WATER' ? 'food' : 'equipment';
  return ITEM_GROUPS.find((group) => group.key === key)!;
}

/** Whether an item passes an Items-tab filter. */
export function matchesItemGroup(filter: ItemGroupFilter, group: ItemGroup): boolean {
  if (filter === 'all') return true;
  return filter === group.key;
}

/* ---------- Bundle templates (Figma 2370:7236 Add bundle, 2370:7352 Edit bundle) ---------- */

/** Bundle name ▾ and Description ▾ suggestions; picking a name fills its description. */
export const BUNDLE_TEMPLATES: readonly { name: string; description: string }[] = [
  { name: 'Family Relief Bundle', description: 'Food, water, and hygiene supplies' },
  { name: 'Emergency Medical Bundle', description: 'First aid and trauma supplies' },
  { name: 'Evacuation Center Bundle', description: 'Shelter and sanitation supplies' },
  { name: 'Infant Care Bundle', description: 'Milk, diapers, and baby essentials' },
  { name: 'Hygiene Bundle', description: 'Soap, toothpaste, and sanitary supplies' },
];

export type ItemStatus = 'in-stock' | 'low-stock' | 'deployed' | 'no-stock' | 'expired';

export interface InventoryItem {
  id: string;
  name: string;
  sku: string;
  category: StockCategoryKey;
  quantity: number;
  unit: string;
  status: ItemStatus;
  /** Shown as written in the design, including its placeholder dates. */
  expiration: string;
}

export const ITEM_STATUS_LABEL: Record<ItemStatus, string> = {
  'in-stock': 'In Stock',
  'low-stock': 'Low Stock',
  deployed: 'Deployed',
  'no-stock': 'No Stock',
  expired: 'Expired',
};

/* ---------- Bundles tab (Figma 895:18429) ---------- */

export type BundleStatus = 'ready' | 'low-stock';

export interface ReliefBundle {
  id: string;
  name: string;
  count: number;
  contents: string;
  status: BundleStatus;
}

/* ---------- Log tab (Figma 895:18364) ---------- */

