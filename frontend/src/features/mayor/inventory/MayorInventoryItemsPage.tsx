import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import {
  ITEM_GROUP_CHIPS,
  OTHERS_MENU,
  itemGroupOf,
  matchesItemGroup,
  type ItemGroupFilter,
} from '../../../data/admin/inventory';
import {
  fetchInventoryItems,
  searchInventoryTrie,
  toUiInventoryItem,
} from '../../../services/inventoryApi';
import { CategoryChips } from '../../admin/inventory/components/CategoryChips';
import { ItemArchiveModal } from '../../admin/inventory/components/ItemArchiveModal';
import { ItemFormModal, type EditableItem } from '../../admin/inventory/components/ItemFormModal';
import { ItemRow } from '../../admin/inventory/components/ItemRow';
import { ItemsHeader } from '../../admin/inventory/components/ItemsHeader';
import { ItemsTableHeader } from '../../admin/inventory/components/ItemsTableHeader';
import { ItemsToolbar, type ItemSortMode } from '../../admin/inventory/components/ItemsToolbar';

type LoadedUiItem = ReturnType<typeof toUiInventoryItem>;

function readCategory(value: string | null): ItemGroupFilter {
  return [...ITEM_GROUP_CHIPS, ...OTHERS_MENU].find((chip) => chip.key === value)?.key ?? 'all';
}

/**
 * Inventory - Items tab (Figma 2370:6267): live items from Spring Boot, Trie prefix search, category chips,
 * Excel export, the Add new item / Edit Item popups and the Item Archive.
 */
export function MayorInventoryItemsPage() {
  const [params] = useSearchParams();
  const category = readCategory(params.get('category'));
  const [items, setItems] = useState<LoadedUiItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<ItemSortMode>('default');
  const [form, setForm] = useState<'add' | EditableItem | null>(null);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadItems = useCallback(async (query: string) => {
    try {
      const trimmed = query.trim();
      const raw = trimmed ? await searchInventoryTrie(trimmed) : await fetchInventoryItems();
      setItems(raw.map(toUiInventoryItem));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch inventory items');
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadItems(searchQuery);
    }, searchQuery.trim() ? 200 : 0);
    return () => clearTimeout(timer);
  }, [searchQuery, loadItems]);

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

  return (
    <>
      <ItemsHeader count={visibleItems.length} />
      <div className="flex flex-col page-canvas">
        <div>
          <ItemsToolbar
            onAdd={() => setForm('add')}
            onArchive={() => setArchiveOpen(true)}
            searchQuery={searchQuery}
            onSearch={setSearchQuery}
            sortMode={sortMode}
            onSortChange={setSortMode}
          />
        </div>
        <div className="mt-6.25">
          <CategoryChips active={category} />
        </div>

        {error && (
          <div className="mt-4 rounded-info border border-red-300 bg-red-50 px-4 py-2.5 text-subtitle font-medium text-red-700">
            {error}
          </div>
        )}

        <div className="mt-6">
          <ItemsTableHeader readOnly />
        </div>
        {visibleItems.length === 0 ? (
          <p className="mt-6 text-subtitle font-medium text-legend-ink/60">
            No items found. Click &ldquo;+ Add&rdquo; to register relief supplies.
          </p>
        ) : (
          <ul className="flex flex-col gap-5.75">
            {visibleItems.map((item) => (
              <li key={item.id}>
                <ItemRow item={item} onEdit={() => setForm(item)} />
              </li>
            ))}
          </ul>
        )}
        {archiveOpen && (
          <ItemArchiveModal onClose={() => setArchiveOpen(false)} onRecovered={() => void loadItems(searchQuery)} />
        )}
        {form && (
          <ItemFormModal
            item={form === 'add' ? undefined : form}
            onClose={() => setForm(null)}
            onSaved={() => void loadItems(searchQuery)}
          />
        )}
      </div>
    </>
  );
}
