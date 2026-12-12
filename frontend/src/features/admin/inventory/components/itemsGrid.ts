/**
 * Column proportions shared by the items header and rows (from the design's column positions).
 * Fractions, so the columns spread across the row at any window width; Edit Details sits at the right edge.
 */
export const ITEMS_GRID = 'grid grid-cols-[258fr_250fr_167fr_162fr_166fr_150fr] items-center gap-x-cell-x px-section';

/**
 * Read-only rows (Mayor view, no Edit Details): fixed column widths spread with equal gaps between them
 * (justify-between), so Item starts at the left padding, Expiration ends at the right one and the row fills the card.
 * Header and rows share these widths, so the headings line up with the cells.
 */
export const ITEMS_GRID_READ_ONLY =
  'grid grid-cols-[16rem_7.5rem_6.5rem_7.5rem_8.5rem] justify-between items-center gap-x-cell-x px-section';
