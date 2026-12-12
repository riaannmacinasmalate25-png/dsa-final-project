import { useCallback, useEffect, useMemo, useState } from 'react';
import { describeApiError } from '../../../services/api';
import { Link, useSearchParams } from 'react-router';
import plusIcon from '../../../assets/admin/inventory/add.svg';
import exportIcon from '../../../assets/admin/inventory/export-navy.svg';
import filterIcon from '../../../assets/admin/inventory/filter-navy.svg';
import emptyIcon from '../../../assets/admin/dashboard/food-pack.svg';
import searchIcon from '../../../assets/records/search.svg';
import {
  ITEM_GROUPS,
  itemGroupOf,
  matchesItemGroup,
  type ItemGroupFilter,
} from '../../../data/admin/inventory';
import { ItemFormModal, type EditableItem } from '../../../features/admin/inventory/components/ItemFormModal';
import { SORT_OPTIONS, type ItemSortMode } from '../../../features/admin/inventory/components/sortOptions';
import { useExcelExport } from '../../../features/admin/inventory/toast/useExcelExport';
import { ADMIN_ROUTES } from '../../../routes';
import {
  fetchInventoryItems,
  searchInventoryTrie,
  toUiInventoryItem,
} from '../../../services/inventoryApi';
import { MobileItemCard } from './components/MobileItemCard';
import { MobileScreenHeading } from './components/MobileScreenHeading';

const TOOL = 'm-btn-compact flex-1 cursor-pointer border border-mobile-tab-border bg-white text-navy';

// Sort and Export share the desktop options and feedback.

// Same categories as the desktop Items tab: All, then each main category.
const CATEGORY_CHIPS: readonly { key: ItemGroupFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  ...ITEM_GROUPS.map((group) => ({ key: group.key, label: group.label })),
];

function readCategory(value: string | null): ItemGroupFilter {
  return CATEGORY_CHIPS.find((chip) => chip.key === value)?.key ?? 'all';
}

interface MobileInventoryItemsPageProps {
  /** Mayor view: no Add and no Edit Details, only search, sort, export and the list. */
  readOnly?: boolean;
  /** Path of this page, for the category chips ("/admin/inventory/items" or "/mayor/inventory/items"). */
  itemsPath?: string;
}

/** Inventory - Items on mobile, wired to Spring Boot API + Trie search + Excel export. */
export function MobileInventoryItemsPage({ readOnly = false, itemsPath = ADMIN_ROUTES.inventoryItems }: MobileInventoryItemsPageProps) {
  const [params] = useSearchParams();
  const category = readCategory(params.get('category'));
  const [items, setItems] = useState<EditableItem[]>([]);
  const [query, setQuery] = useState('');
  const [sortMode, setSortMode] = useState<ItemSortMode>('default');
  const [form, setForm] = useState<'add' | EditableItem | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const { exporting, exportExcel } = useExcelExport();

  const loadItems = useCallback(async (searchText: string) => {
    try {
      const trimmed = searchText.trim();
      const raw = trimmed ? await searchInventoryTrie(trimmed) : await fetchInventoryItems();
      setItems(raw.map(toUiInventoryItem));
      setError(null);
    } catch (err) {
      setError(describeApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadItems(query);
    }, query.trim() ? 200 : 0);
    return () => clearTimeout(timer);
  }, [query, loadItems]);

  const visibleItems = useMemo(() => {
    const filtered = items.filter((item) => matchesItemGroup(category, itemGroupOf(item.backendCategory)));
    const copy = [...filtered];
    if (sortMode === 'name') {
      copy.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortMode === 'qty-asc') {
      copy.sort((a, b) => a.quantity - b.quantity);
    } else if (sortMode === 'qty-desc') {
      copy.sort((a, b) => b.quantity - a.quantity);
    } else if (sortMode === 'exp-asc') {
      copy.sort((a, b) => {
        if (!a.rawExpiration && !b.rawExpiration) return 0;
        if (!a.rawExpiration) return 1;
        if (!b.rawExpiration) return -1;
        return a.rawExpiration.localeCompare(b.rawExpiration);
      });
    } else {
      copy.sort((a, b) => b.backendId - a.backendId);
    }
    return copy;
  }, [items, category, sortMode]);

  const categoryLabel = CATEGORY_CHIPS.find((chip) => chip.key === category)?.label ?? '';

  return (
    <>
      <MobileScreenHeading
        title="Inventory Items"
        action={
          !readOnly && (
          <button
            type="button"
            onClick={() => setForm('add')}
            className="m-btn-compact cursor-pointer bg-navy text-white hover:brightness-125"
          >
            <img src={plusIcon} alt="" className="h-4 w-3.5" />
            Add
          </button>
          )
        }
      />
      <div className="flex flex-col gap-2">
        <label className="flex min-h-11.5 items-center gap-2 rounded-card border border-mobile-tab-border bg-white px-2.5 focus-within:border-inv-link">
          <img src={searchIcon} alt="" className="h-4.5 w-4.25 opacity-50" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search items, names or SKU"
            aria-label="Search items, names or SKU"
            className="min-w-0 flex-1 bg-transparent text-inv-sm text-inv-ink outline-none placeholder:text-mobile-tab-text"
          />
        </label>
        <div className="flex gap-2">
          {/* A native list on phones: every sort order can be picked directly. */}
          <label className={`${TOOL} relative`}>
            <img src={filterIcon} alt="" className="h-3.25 w-4" />
            <span className="truncate">Sort: {SORT_OPTIONS.find((o) => o.value === sortMode)?.label}</span>
            <select
              aria-label="Sort items"
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as ItemSortMode)}
              className="absolute inset-0 cursor-pointer opacity-0"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <button type="button" onClick={exportExcel} disabled={exporting} className={`${TOOL} disabled:opacity-60`}>
            <img src={exportIcon} alt="" className="h-3.5 w-4" />
            {exporting ? 'Exporting...' : 'Export Excel'}
          </button>
        </div>
        <nav aria-label="Item categories" className="flex flex-wrap gap-1.5">
          {CATEGORY_CHIPS.map((chip) => {
            const active = chip.key === category;
            return (
              <Link
                key={chip.key}
                to={chip.key === 'all' ? itemsPath : `${itemsPath}?category=${chip.key}`}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-11 items-center rounded-[20px] px-2.25 text-inv-2xs font-semibold ${
                  active ? 'bg-navy text-white' : 'border border-mobile-tab-border bg-white text-navy'
                }`}
              >
                {chip.label}
              </Link>
            );
          })}
        </nav>
      </div>
      {error && (
        <div className="rounded-[12px] border border-red-300 bg-red-50 px-3 py-2 text-inv-xs font-medium text-red-700">
          {error}
        </div>
      )}
      <p className="flex items-center gap-1">
        <span className="flex-1 text-inv-xs font-semibold text-inv-ink">
          {loading ? 'Loading items...' : `${visibleItems.length} ${visibleItems.length === 1 ? 'item' : 'items'} found`}
        </span>
      </p>
      {loading ? null : visibleItems.length > 0 ? (
        <ul className="flex flex-col gap-2.25">
          {visibleItems.map((item) => (
            <li key={item.id}>
              <MobileItemCard item={item} onEdit={readOnly ? undefined : () => setForm(item)} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-col items-center gap-1.5 rounded-[14px] border border-mobile-tab-border bg-white px-4 py-6 text-center">
          <img src={emptyIcon} alt="" className="h-5 w-5.5" />
          <p className="mt-1 text-inv-name font-bold text-inv-ink">
            {query.trim() ? 'No matching items' : `No items in ${categoryLabel}`}
          </p>
          <p className="text-inv-xs text-mobile-tab-text">
            {query.trim() ? 'Try another search term or category.' : 'Items added here will appear in this list.'}
          </p>
          {query.trim() && (
            <button type="button" onClick={() => setQuery('')} className="mt-1 min-h-11 cursor-pointer px-3 text-inv-xs font-semibold text-navy underline underline-offset-2">
              Clear search
            </button>
          )}
        </div>
      )}
      {form && !readOnly && (
        <ItemFormModal
          item={form === 'add' ? undefined : form}
          onClose={() => setForm(null)}
          onSaved={() => void loadItems(query)}
        />
      )}
    </>
  );
}
