import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import type { DistributionKey, DistributionShare } from '../../../../data/admin/inventory';
import { ADMIN_ROUTES } from '../../../../routes';
import { useExcelExport } from '../toast/useExcelExport';

const COLOR: Record<DistributionKey, string> = {
  food: 'bg-stock-food',
  beverages: 'bg-stock-rescue',
  medicine: 'bg-stock-medicine',
  equipment: 'bg-stock-medical',
  other: 'bg-stock-other',
};

interface StockDistributionCardProps {
  categories: readonly DistributionShare[];
  /** Where "View all items" goes: the Items tab of the view this card is shown in. */
  itemsTo?: string;
}

/** Slim stock-by-category bar; each legend entry shows its label and percentage under its segment. */
export function StockDistributionCard({ categories, itemsTo = ADMIN_ROUTES.inventoryItems }: StockDistributionCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { exportExcel } = useExcelExport();
  const menuRef = useRef<HTMLDivElement>(null);

  // Close the menu on Escape or a click anywhere else.
  useEffect(() => {
    if (!menuOpen) return;
    const onPointer = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const nonZero = categories.filter((category) => (category.percent ?? 0) > 0);

  return (
    <section className="rounded-info border-[0.5px] border-black/20 bg-white pt-4.5 pr-4 pb-3 pl-7.75 shadow-control">
      <header className="flex items-start justify-between pr-7">
        <div>
          <h2 className="text-card-title leading-none font-bold text-legend-ink/65">STOCK DISTRIBUTION</h2>
          <p className="pl-4.5 text-label leading-tight font-semibold text-legend-ink/80">Stock levels by category</p>
        </div>
        <div ref={menuRef} className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label="Stock distribution options"
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            className="cursor-pointer px-1 text-card-title leading-none font-bold text-legend-ink/65"
          >
            ⋯
          </button>
          {menuOpen && (
            <div
              role="menu"
              aria-label="Stock distribution options"
              className="absolute top-full right-0 z-20 mt-1 min-w-44 overflow-hidden rounded-card bg-white py-1 text-subtitle font-semibold text-legend-ink shadow-raised"
            >
              <Link
                role="menuitem"
                to={itemsTo}
                onClick={() => setMenuOpen(false)}
                className="block px-4 py-2 hover:bg-field-fill"
              >
                View all items
              </Link>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  exportExcel();
                }}
                className="block w-full cursor-pointer px-4 py-2 text-left hover:bg-field-fill"
              >
                Export to Excel
              </button>
            </div>
          )}
        </div>
      </header>

      <div className="mt-2 flex h-4.75 gap-1 overflow-hidden rounded-full bg-field-fill" role="img" aria-label="Stock levels by category">
        {nonZero.map((category) => (
          <span key={category.key} className={COLOR[category.key]} style={{ flexGrow: category.share }} />
        ))}
      </div>
      <ul className="mt-3.5 grid grid-cols-5 gap-3">
        {categories.map((category) => (
          <li
            key={category.key}
            className="flex min-w-0 items-center gap-2 px-1 text-caption font-medium text-legend-ink"
          >
            <span className={`size-2.75 shrink-0 ${COLOR[category.key]}`} />
            <span className="truncate">{category.label}</span>
            <span className="shrink-0 tabular-nums">{(category.percent ?? 0).toFixed(1)}%</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
