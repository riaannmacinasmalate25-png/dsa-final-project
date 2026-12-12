import { ITEMS_GRID, ITEMS_GRID_READ_ONLY } from './itemsGrid';

const HEADING = 'type-section-header text-legend-ink/75';

/** Column headings above the item rows. readOnly matches rows without Edit Details (Mayor view). */
export function ItemsTableHeader({ readOnly = false }: { readOnly?: boolean }) {
  return (
    <div className={`${readOnly ? ITEMS_GRID_READ_ONLY : ITEMS_GRID} h-8.25`}>
      <span className={`${HEADING}`}>ITEM</span>
      <span className={`${HEADING} text-center`}>CATEGORY</span>
      <span className={`${HEADING} text-center`}>STOCK</span>
      <span className={`${HEADING} text-center`}>STATUS</span>
      <span className={`${HEADING} text-center`}>EXPIRATION</span>
      {!readOnly && <span aria-hidden />}
    </div>
  );
}
