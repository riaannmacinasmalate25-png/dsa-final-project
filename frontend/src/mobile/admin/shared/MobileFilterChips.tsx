export interface FilterChipOption<T extends string> {
  value: T;
  label: string;
  /** Shown after the label, e.g. "Pending (12)". */
  count?: number;
}

interface MobileFilterChipsProps<T extends string> {
  /** Accessible name of the group, e.g. "Distribution status". */
  label: string;
  options: readonly FilterChipOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

/** Horizontal scroller of status chips (All, Pending, Ready, Dispatched...). The scroller bleeds to the screen edges. */
export function MobileFilterChips<T extends string>({ label, options, value, onChange }: MobileFilterChipsProps<T>) {
  return (
    <div role="tablist" aria-label={label} className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(option.value)}
            className={`m-chip shrink-0 cursor-pointer border transition ${
              active ? 'border-navy bg-navy text-white' : 'border-catalog-border bg-white text-navy hover:bg-card'
            }`}
          >
            {option.label}
            {option.count != null && <span className="tabular-nums">({option.count.toLocaleString('en-US')})</span>}
          </button>
        );
      })}
    </div>
  );
}
