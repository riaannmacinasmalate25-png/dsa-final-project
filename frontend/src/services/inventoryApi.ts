import foodPackIcon from '../assets/admin/dashboard/food-pack.svg';
import firstAidKitIcon from '../assets/admin/dashboard/first-aid-kit.svg';
import type { StockActivity, StockCategoryKey } from '../data/admin/dashboard';
import {
  itemGroupOf,
  type BackendCategoryKey,
  type DistributionShare,
  type InventoryItem as UiInventoryItem,
  type ItemGroupKey,
  type ItemStatus as UiItemStatus,
  type ReliefBundle as UiReliefBundle,
} from '../data/admin/inventory';
import { formatDate } from '../lib/dates';
import { apiFetch, apiUrl, getAuthToken } from './api';

export type BackendItemCategory = BackendCategoryKey;

type BackendItemStatus =
  | 'AVAILABLE'
  | 'LOW_STOCK'
  | 'RESTOCK_NEEDED'
  | 'OUT_OF_STOCK'
  | 'EXPIRED'
  | 'ARCHIVED';

/** Whether stock is entered in base units (cans) or in whole containers (boxes). */
export type QuantityUnit = 'BASE_UNIT' | 'CONTAINER';

export interface BackendInventoryItem {
  id: number;
  sku: string;
  /** Product name as typed, e.g. "Corned Beef". */
  name: string;
  /** Name for lists: brand in front, supplier beside it, e.g. "Argentina Corned Beef (DSWD)". */
  displayName?: string;
  category: BackendItemCategory;
  /** Stock in base units (cans, tablets, pieces). */
  quantity: number;
  unit: string;
  lowStockThreshold: number;
  maximumStock?: number | null;
  expirationDate: string | null;
  supplier: string | null;
  subcategory?: string | null;
  productType?: string | null;
  productVariant?: string | null;
  brand?: string | null;
  packageSize?: number | null;
  packageSizeUnit?: string | null;
  containerType?: string | null;
  unitsPerContainer?: number | null;
  piecesPerUnit?: number | null;
  itemSize?: string | null;
  widthMeters?: number | null;
  lengthMeters?: number | null;
  /** Unexpired stock of the whole product (all its supplies); Low Stock compares this to the threshold. */
  productUsableStock?: number | null;
  usableQuantity?: number;
  fullContainers?: number | null;
  unitsOutsideContainers?: number | null;
  status: BackendItemStatus;
  deleted?: boolean;
  deletedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

/** Classification and packaging fields shared by Add and Edit. */
export interface ItemSpecPayload {
  subcategory?: string | null;
  productType?: string | null;
  productVariant?: string | null;
  brand?: string | null;
  packageSize?: number | null;
  packageSizeUnit?: string | null;
  containerType?: string | null;
  unitsPerContainer?: number | null;
  piecesPerUnit?: number | null;
  size?: string | null;
  widthMeters?: number | null;
  lengthMeters?: number | null;
}

export interface ItemCreatePayload extends ItemSpecPayload {
  /** Ignored: the backend generates the SKU. */
  sku?: string;
  name: string;
  category: BackendItemCategory;
  quantity: number;
  /** CONTAINER: quantity is in containers (boxes) and the backend converts it to base units. */
  quantityUnit?: QuantityUnit;
  unit: string;
  lowStockThreshold?: number;
  expirationDate?: string | null;
  supplier?: string | null;
}

interface ItemUpdatePayload extends ItemSpecPayload {
  name?: string;
  category?: BackendItemCategory;
  unit?: string;
  lowStockThreshold?: number;
  expirationDate?: string | null;
  supplier?: string | null;
}

interface StockAdjustmentPayload {
  adjustmentQuantity: number;
  quantityUnit?: QuantityUnit;
  remarks?: string;
}

export interface BackendBundleItem {
  id: number;
  item: BackendInventoryItem;
  quantityRequired: number;
}

/** One recipe line as a product pool: every brand and supply of the product counts together. */
export interface BackendRecipePool {
  itemId: number;
  label: string;
  /** Unit of quantityRequired and usableStock: kg for rice, else the item's unit. */
  unit?: string;
  quantityRequired: number;
  usableStock: number;
}

export interface BackendBundleWithCalc {
  id: number;
  bundleCode: string;
  name: string;
  description: string | null;
  createdAt?: string;
  /** Kits already assembled and available for deployment. */
  assembledCount?: number;
  /** How many more kits current stock could still produce (Greedy Bottleneck). */
  maxProducibleKits: number;
  bottleneckItemId: number | null;
  bottleneckItemName: string | null;
  bottleneckAvailable: number;
  bottleneckRequiredPerKit: number;
  recipeItems: BackendBundleItem[];
  recipePools?: BackendRecipePool[];
}

export interface BundleCreatePayload {
  bundleCode: string;
  name: string;
  description?: string;
  items: { itemId: number; quantityRequired: number }[];
  /** Kits to assemble immediately on create (deducts component stock). */
  quantity?: number;
}

/** One product for the bundle item picker; itemId is the pool's representative, sent as the bundle line's itemId. */
export interface BundlePool {
  itemId: number;
  label: string;
  category: BackendItemCategory;
  unit: string;
  usableStock: number;
  totalStock: number;
  brands: {
    itemId: number;
    name: string;
    brand: string | null;
    supplier: string | null;
    sku: string;
    quantity: number;
    usableStock: number;
    expirationDate: string | null;
  }[];
}

interface BackendDashboardSummary {
  totalItems: number;
  totalStockQuantity: number;
  availableCount: number;
  lowStockCount: number;
  restockNeededCount: number;
  outOfStockCount: number;
  expiredCount: number;
  expiringSoonCount: number;
  readyBundlesCount?: number;
}

/** One product that needs restocking, most urgent first. */
export interface RestockAlert {
  urgencyScore: number;
  productName: string;
  productStock: number;
  item: BackendInventoryItem;
}

export interface BackendStockTransaction {
  id: number;
  itemId: number | null;
  itemSku: string | null;
  itemName: string | null;
  bundleId: number | null;
  bundleName: string | null;
  transactionType: string;
  quantityChanged: number;
  previousQuantity: number;
  newQuantity: number;
  sourceSubsystem: string | null;
  remarks: string | null;
  timestamp: string;
  /** Logged-in admin who made the movement; null for system moves. */
  performedBy?: string | null;
}

/* ---------- Category schema (GET /category-options) ---------- */

export type LevelField = 'SUBCATEGORY' | 'PRODUCT_TYPE' | 'VARIANT' | 'BRAND';
export type PackagingField = 'CONTAINER' | 'CONTENT' | 'PIECES_PER_UNIT' | 'DIMENSIONS' | 'SIZE';

export interface CategoryLevel {
  depth: number;
  field: LevelField;
  label: string;
  /** Depth of the level whose value narrows this level's options (0 = none). */
  parentDepth: number;
}

export interface BaseUnitRule {
  baseUnit: string;
  requires: PackagingField[];
  contentLabel: string | null;
  contentUnits: string[];
  containerTypes: string[];
}

export interface CategorySchema {
  value: BackendItemCategory;
  label: string;
  chartGroup: 'MAIN' | 'OTHERS';
  requiresExpiration: boolean;
  levels: CategoryLevel[];
  baseUnits: BaseUnitRule[];
}

export interface CategoryOption {
  id: number;
  category: BackendItemCategory;
  depth: number;
  parentValue: string;
  value: string;
}

export interface CategoryOptions {
  categories: CategorySchema[];
  clothingSizes: string[];
  options: CategoryOption[];
}

/** Item field that stores each classification level. */
export const LEVEL_KEY: Record<LevelField, 'subcategory' | 'productType' | 'productVariant' | 'brand'> = {
  SUBCATEGORY: 'subcategory',
  PRODUCT_TYPE: 'productType',
  VARIANT: 'productVariant',
  BRAND: 'brand',
};

/* ---------- Mapping Helpers ---------- */

/** Coarse stock group used by the mobile screens and the bundle catalog cards. */
export function toUiCategory(category: BackendItemCategory, subcategory?: string | null): StockCategoryKey {
  switch (category) {
    case 'FOOD':
    case 'BEVERAGES':
    case 'FOOD_AND_WATER':
      return 'food';
    case 'MEDICINE':
    case 'MEDICAL':
    case 'MEDICAL_EQUIPMENT':
      return 'medical';
    case 'RESCUE_GEAR':
      return 'rescue';
    case 'EQUIPMENT':
      if (subcategory === 'Medical Equipment') return 'medical';
      if (subcategory === 'Rescue Gear') return 'rescue';
      return 'other';
    default:
      return 'other';
  }
}

function toUiStatus(status: BackendItemStatus): UiItemStatus {
  switch (status) {
    case 'AVAILABLE':
      return 'in-stock';
    case 'LOW_STOCK':
    case 'RESTOCK_NEEDED':
      return 'low-stock';
    case 'EXPIRED':
      return 'expired';
    case 'OUT_OF_STOCK':
    default:
      return 'no-stock';
  }
}

function formatExpirationDate(dateStr: string | null): string {
  if (!dateStr) return 'No expiration';
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/** "12:34am, 11/12/26" as in the Items rows and the archive lists. */
export function formatRecordTime(iso: string | null | undefined): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const time = date
    .toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
    .replace(' ', '')
    .toLowerCase();
  const day = date.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: '2-digit' });
  return `${time}, ${day}`;
}

/** "2 box + 4 can" when the item is packed in containers, else "". */
function containerBreakdown(item: BackendInventoryItem): string {
  if (!item.containerType || !item.unitsPerContainer || item.fullContainers == null) return '';
  const rest = item.unitsOutsideContainers ?? 0;
  return `${item.fullContainers} ${item.containerType}${rest > 0 ? ` + ${rest} ${item.unit}` : ''}`;
}

export function toUiInventoryItem(item: BackendInventoryItem): UiInventoryItem & {
  backendId: number;
  /** The product name as stored (without brand and supplier). */
  baseName: string;
  rawExpiration: string;
  lowStockThreshold: number;
  supplier: string;
  backendCategory: BackendItemCategory;
  group: ItemGroupKey;
  groupLabel: string;
  subcategory: string;
  productType: string;
  productVariant: string;
  brand: string;
  addedAt: string;
  containers: string;
  raw: BackendInventoryItem;
} {
  const group = itemGroupOf(item.category);
  return {
    id: String(item.id),
    backendId: item.id,
    name: item.displayName ?? item.name,
    baseName: item.name,
    sku: item.sku,
    category: toUiCategory(item.category, item.subcategory),
    backendCategory: item.category,
    quantity: item.quantity,
    unit: item.unit,
    status: toUiStatus(item.status),
    expiration: formatExpirationDate(item.expirationDate),
    rawExpiration: item.expirationDate ?? '',
    lowStockThreshold: item.lowStockThreshold,
    supplier: item.supplier ?? '',
    group: group.key,
    // Only the main category; the Items tab shows the equipment type (e.g. Medical Equipment) under the Equipment chip.
    groupLabel: group.label,
    subcategory: item.subcategory ?? '',
    productType: item.productType ?? '',
    productVariant: item.productVariant ?? '',
    brand: item.brand ?? '',
    addedAt: formatRecordTime(item.createdAt),
    containers: containerBreakdown(item),
    raw: item,
  };
}

export function toUiBundle(bundle: BackendBundleWithCalc): UiReliefBundle & {
  backendId: number;
  bundleCode: string;
  description: string;
  bottleneckItemName: string | null;
  maxProducibleKits: number;
  recipeItems: BackendBundleItem[];
  recipePools: BackendRecipePool[];
} {
  const pools = bundle.recipePools ?? [];
  const contentsSummary =
    pools.length > 0
      ? pools.map((pool) => (pool.unit === 'kg' ? `${pool.quantityRequired} kg ${pool.label}` : `${pool.quantityRequired}× ${pool.label}`)).join(', ')
      : bundle.recipeItems && bundle.recipeItems.length > 0
        ? bundle.recipeItems.map((ri) => `${ri.quantityRequired}× ${ri.item?.name ?? 'Item'}`).join(', ')
        : bundle.description || 'No recipe items';

  return {
    id: String(bundle.id),
    backendId: bundle.id,
    bundleCode: bundle.bundleCode,
    description: bundle.description ?? '',
    name: bundle.name,
    count: bundle.assembledCount ?? 0,
    contents: contentsSummary,
    status: (bundle.assembledCount ?? 0) > 0 ? 'ready' : 'low-stock',
    bottleneckItemName: bundle.bottleneckItemName,
    maxProducibleKits: bundle.maxProducibleKits ?? 0,
    recipeItems: bundle.recipeItems ?? [],
    recipePools: pools,
  };
}

/** "Today, 10:40 AM", "Yesterday, 4:04 PM" or "Dec 9, 4:04 PM", as on the Live Activity and Log cards. */
function formatActivityTime(iso: string | undefined): string {
  if (!iso) return 'Just now';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Just now';
  const time = date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOfDay(new Date()) - startOfDay(date)) / 86_400_000);
  if (days === 0) return `Today, ${time}`;
  if (days === 1) return `Yesterday, ${time}`;
  return `${formatDate(date)}, ${time}`;
}

/**
 * One stock transaction as a Live Activity / Log card.
 * Pass the item units (by item id) to show the change as "-50 cans" like the design.
 */
export function toStockActivity(tx: BackendStockTransaction, unitByItemId?: ReadonlyMap<number, string>): StockActivity {
  const isOut = tx.quantityChanged < 0;
  const isMedical = (tx.itemName ?? '').toLowerCase().includes('aid') || (tx.itemName ?? '').toLowerCase().includes('med');
  const unit = tx.itemId !== null ? unitByItemId?.get(tx.itemId) : undefined;

  return {
    id: String(tx.id),
    item: tx.bundleName ? `${tx.bundleName} (${tx.itemName ?? ''})` : tx.itemName ?? tx.itemSku ?? 'Inventory Item',
    time: formatActivityTime(tx.timestamp),
    // Bundles are archived, not deleted; older log rows still carry the old wording.
    detail: (tx.remarks || tx.transactionType).replace(
      /Restored components from deleted ready bundle:/i,
      'Returned to stock from archived ready bundle:',
    ),
    change: `${tx.quantityChanged > 0 ? '+' : ''}${tx.quantityChanged}${unit ? ` ${unit}` : ''}`,
    direction: isOut ? 'out' : 'in',
    icon: isMedical ? firstAidKitIcon : foodPackIcon,
    performedBy: tx.performedBy ?? undefined,
  };
}

/** Item id to unit, for {@link toStockActivity}. */
export function unitsById(items: readonly BackendInventoryItem[]): Map<number, string> {
  return new Map(items.map((item) => [item.id, item.unit]));
}

/* ---------- REST API Calls ---------- */

/** Backend sort within each status group (Expired, then Out / Low / In); groups never mix. */
export type ItemSort = 'expiration' | 'name' | 'quantity' | 'category' | 'status' | 'sku' | 'newest';

export async function fetchInventoryItems(params?: {
  category?: BackendItemCategory;
  status?: BackendItemStatus;
  search?: string;
  sort?: ItemSort;
  dir?: 'asc' | 'desc';
  groupOrder?: 'out-first' | 'in-first';
}): Promise<BackendInventoryItem[]> {
  const qs = new URLSearchParams();
  if (params?.category) qs.set('category', params.category);
  if (params?.status) qs.set('status', params.status);
  if (params?.search) qs.set('search', params.search);
  if (params?.sort) qs.set('sort', params.sort);
  if (params?.dir) qs.set('dir', params.dir);
  if (params?.groupOrder) qs.set('groupOrder', params.groupOrder);
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return apiFetch<BackendInventoryItem[]>(`/v1/inventory/items${suffix}`);
}

export async function searchInventoryTrie(query: string): Promise<BackendInventoryItem[]> {
  return apiFetch<BackendInventoryItem[]>(`/v1/inventory/search/trie?q=${encodeURIComponent(query)}`);
}

export async function fetchCategoryOptions(): Promise<CategoryOptions> {
  return apiFetch<CategoryOptions>('/v1/inventory/category-options');
}

export async function createInventoryItem(payload: ItemCreatePayload): Promise<BackendInventoryItem> {
  return apiFetch<BackendInventoryItem>('/v1/inventory/items', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchInventoryItem(id: number): Promise<BackendInventoryItem> {
  return apiFetch<BackendInventoryItem>(`/v1/inventory/items/${id}`);
}

export async function updateInventoryItem(id: number, payload: ItemUpdatePayload): Promise<BackendInventoryItem> {
  return apiFetch<BackendInventoryItem>(`/v1/inventory/items/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function adjustInventoryStock(
  id: number,
  payload: StockAdjustmentPayload,
): Promise<BackendInventoryItem> {
  return apiFetch<BackendInventoryItem>(`/v1/inventory/items/${id}/adjust`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

/** Archives an item on the server: it stops counting toward stock and is listed in the Item Archive. */
export async function deleteInventoryItem(id: number): Promise<void> {
  await apiFetch<unknown>(`/v1/inventory/items/${id}`, {
    method: 'DELETE',
  });
}

export async function fetchArchivedItems(): Promise<BackendInventoryItem[]> {
  return apiFetch<BackendInventoryItem[]>('/v1/inventory/items/archived');
}

export async function restoreInventoryItem(id: number): Promise<BackendInventoryItem> {
  return apiFetch<BackendInventoryItem>(`/v1/inventory/items/${id}/restore`, { method: 'POST' });
}

export async function fetchBundles(): Promise<BackendBundleWithCalc[]> {
  return apiFetch<BackendBundleWithCalc[]>('/v1/inventory/bundles');
}

/** Products for the bundle item picker, all brands and supplies of each product counted together. */
export async function fetchBundlePools(search?: string): Promise<BundlePool[]> {
  const suffix = search?.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
  return apiFetch<BundlePool[]>(`/v1/inventory/bundles/pools${suffix}`);
}

export async function createBundle(payload: BundleCreatePayload): Promise<unknown> {
  return apiFetch<unknown>('/v1/inventory/bundles', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function assembleBundle(id: number, count = 1): Promise<unknown> {
  return apiFetch<unknown>(`/v1/inventory/bundles/${id}/assemble?count=${count}`, {
    method: 'POST',
  });
}

export async function updateBundle(id: number, payload: BundleCreatePayload): Promise<unknown> {
  return apiFetch<unknown>(`/v1/inventory/bundles/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

/** Archives a bundle: ready kits go back to stock and the recipe is kept for Recover. */
export async function deleteBundle(id: number): Promise<void> {
  await apiFetch<unknown>(`/v1/inventory/bundles/${id}`, {
    method: 'DELETE',
  });
}

/** Recovers an archived bundle with its recipe (0 ready kits). */
export async function restoreBundle(id: number): Promise<void> {
  await apiFetch<unknown>(`/v1/inventory/bundles/${id}/restore`, { method: 'POST' });
}

export async function fetchDashboardSummary(): Promise<BackendDashboardSummary> {
  return apiFetch<BackendDashboardSummary>('/v1/inventory/dashboard/summary');
}

/** Products at or below their low stock threshold, most urgent first (one entry per product). */
export async function fetchRestockQueue(): Promise<RestockAlert[]> {
  return apiFetch<RestockAlert[]>('/v1/inventory/dashboard/restock-queue');
}

export async function fetchRecentTransactions(): Promise<BackendStockTransaction[]> {
  return apiFetch<BackendStockTransaction[]>('/v1/inventory/transactions/recent');
}

export async function fetchAllTransactions(): Promise<BackendStockTransaction[]> {
  return apiFetch<BackendStockTransaction[]>('/v1/inventory/transactions');
}

/**
 * Downloads the inventory Excel file. Throws when the server fails, so the caller can say so
 * (the old new-tab download failed silently).
 */
export async function downloadInventoryExcel(): Promise<void> {
  // The export needs an admin or mayor login, so the session token goes with it.
  const token = getAuthToken();
  const response = await fetch(apiUrl('/v1/inventory/export/excel'), {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (response.status === 401 || response.status === 403) {
    throw new Error('Log in as an admin or the mayor to export the inventory.');
  }
  if (!response.ok) throw new Error(`The Excel export failed (server error ${response.status}). Please try again.`);
  const blob = await response.blob();
  const named = /filename="?([^";]+)"?/i.exec(response.headers.get('Content-Disposition') ?? '')?.[1];
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = named ?? `inventory-${new Date().toISOString().slice(0, 10)}.xlsx`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

/** Low Stock Alert text from the restock queue, shared by the Dashboard and Log tabs. */
export function restockAlertText(queue: readonly RestockAlert[]): { title: string; detail: string } {
  if (queue.length === 0) {
    return { title: 'All stock levels healthy', detail: 'No items are currently below their safety threshold.' };
  }
  const names = queue.slice(0, 3).map((alert) => alert.productName).join(', ');
  return {
    title: `${queue.length} item${queue.length === 1 ? ' is' : 's are'} running low`,
    detail: `${names}${queue.length > 3 ? ` and ${queue.length - 3} more` : ''} require immediate restocking.`,
  };
}

export type InventoryStatKey = 'total' | 'ready' | 'low-stock' | 'stock-units';

/**
 * The four inventory summary card numbers (Total Items, Ready Bundles, Low Stock Alert, Total Stock Units), shared
 * by the Inventory Dashboard and both Admin Dashboards so they always agree. Item counts are per product; Total Stock
 * Units adds up every unit on hand (cans, tablets, pieces) across all items.
 */
export async function fetchInventoryStatValues(): Promise<Record<InventoryStatKey, number>> {
  const summary = await fetchDashboardSummary();
  return {
    total: summary.totalItems,
    ready: summary.readyBundlesCount ?? 0,
    'low-stock': summary.lowStockCount + summary.restockNeededCount + summary.outOfStockCount,
    'stock-units': summary.totalStockQuantity,
  };
}

type ShareKey = DistributionShare['key'];

/** Stock Distribution segments (Figma 2370:6126): the four main categories, then Others. */
const SEGMENTS: readonly { key: ShareKey; label: string }[] = [
  { key: 'food', label: 'Food' },
  { key: 'beverages', label: 'Beverages' },
  { key: 'medicine', label: 'Medicine' },
  { key: 'equipment', label: 'Equipment' },
  { key: 'other', label: 'Others' },
];

/**
 * Units on hand per segment; Shelter Materials, Clothing and Hygiene Supplies are Others.
 * Shared by the Inventory Dashboard and the Admin Dashboard so both bars agree.
 */
export function computeStockDistribution(items: BackendInventoryItem[]): DistributionShare[] {
  const counts: Record<ShareKey, number> = { food: 0, beverages: 0, medicine: 0, equipment: 0, other: 0 };
  for (const item of items) {
    const group = itemGroupOf(item.category);
    const key: ShareKey = group.others ? 'other' : (group.key as ShareKey);
    counts[key] += Math.max(0, item.quantity);
  }
  const total = Object.values(counts).reduce((sum, n) => sum + n, 0);
  return SEGMENTS.map(({ key, label }) => ({
    key,
    label,
    share: counts[key],
    // One decimal place (e.g. 12.5%) so small shares still show.
    percent: total > 0 ? Math.round((counts[key] / total) * 1000) / 10 : 0,
  }));
}
