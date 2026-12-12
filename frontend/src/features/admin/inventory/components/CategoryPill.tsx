import { ITEM_PILL_SIZE } from './pillSize';

interface CategoryPillProps {
  label: string;
}

/** Navy category tag in an item row. */
export function CategoryPill({ label }: CategoryPillProps) {
  return (
    <span
      title={label}
      className={`inline-flex ${ITEM_PILL_SIZE} items-center justify-center rounded-info bg-navy px-2 text-label font-medium whitespace-nowrap text-white`}
    >
      <span className="truncate">{label}</span>
    </span>
  );
}
