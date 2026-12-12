export interface FilterChipOption<T extends string> {
  value: T;
  label: string;
  /** Shown after the label, e.g. "Claimed (12)". */
  count?: number;
}

/**
 * A row of filter chips (one is always selected), the mobile version of the desktop tab buttons.
 * Scrolls sideways when the chips do not fit.
 */
export function MobileFilterChips<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly FilterChipOption<T>[];
  value: T;
  onChange: (next: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={`shrink-0 cursor-pointer rounded-tab px-3 py-1.5 font-heading text-caption font-semibold whitespace-nowrap transition-colors ${
            value === option.value ? 'bg-primary text-white' : 'bg-mayor-tile text-navy'
          }`}
        >
          {option.label}
          {option.count !== undefined ? ` (${option.count})` : ''}
        </button>
      ))}
    </div>
  );
}
