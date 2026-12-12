import type { IncidentCategory } from '../../../../features/incident-report/types';

/** Icon sizes from the mobile Figma tiles (2626:12056), so each icon keeps its proportions. */
const ICON_CLASS: Record<IncidentCategory, string> = {
  fire: 'h-6 w-5.25',
  crime: 'size-8',
  medical: 'size-6',
  rescue: 'size-6.5',
  utility: 'size-6.75',
  other: 'size-7',
};

interface MobileCategoryOptionProps {
  value: IncidentCategory;
  label: string;
  icon: string;
  selected: boolean;
  onSelect: (value: IncidentCategory) => void;
}

/** FIRE / CRIME / ... tile on mobile step 02 (105 x 49, 15px radius). */
export function MobileCategoryOption({ value, label, icon, selected, onSelect }: MobileCategoryOptionProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={() => onSelect(value)}
      className={`flex h-mobile-choice cursor-pointer items-center justify-center gap-1.5 rounded-search border text-xs font-extrabold transition ${
        selected
          ? 'border-primary bg-primary/10 text-primary ring-2 ring-primary/30'
          : 'border-field-border bg-white text-navy hover:border-primary/60'
      }`}
    >
      <img src={icon} alt="" className={`shrink-0 ${ICON_CLASS[value]}`} />
      {label}
    </button>
  );
}
