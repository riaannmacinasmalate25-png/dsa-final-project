import searchIcon from '../../../assets/hotlines/search.png';

interface MobileSearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  /** Accessible name; the field has no visible label. */
  label?: string;
}

/** 44px search field. 16px text so iOS Safari does not zoom on focus. */
export function MobileSearchBar({ value, onChange, placeholder = 'Search', label = 'Search' }: MobileSearchBarProps) {
  return (
    <label className="flex h-11 items-center gap-3 rounded-lg border border-catalog-border bg-white px-3.5">
      <img src={searchIcon} alt="" className="size-4 shrink-0" />
      <span className="sr-only">{label}</span>
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="min-w-0 flex-1 bg-transparent text-ink outline-none m-type-input placeholder:text-placeholder"
      />
    </label>
  );
}
