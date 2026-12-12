import raisedSearchIcon from '../assets/hotlines/search.png';
import { searchText } from '../lib/fieldRules';
import insetSearchIcon from '../assets/records/search.svg';
import pillSearchIcon from '../assets/admin/inventory/catalog-search.svg';

type SearchInputVariant = 'raised' | 'compact' | 'inset' | 'wide' | 'pill' | 'table';

interface SearchInputProps {
  placeholder: string;
  /** Accessible name for the field. */
  label: string;
  /** Leave out for a static box that only shows the placeholder (not clickable yet). */
  onSearch?: (query: string) => void;
/** Pass the current text to control the field (so the page can clear it). Leave out for an uncontrolled field. */
  value?: string;
  /** raised: Hotlines search box. compact: Track Status search. inset: Historical Records search well. wide: Queue search (takes focus, no search yet). pill: admin Inventory search bar (white, navy outline). table: admin Queue table search. */
  variant?: SearchInputVariant;
}

const VARIANTS: Record<
  SearchInputVariant,
  {
    box: string;
    icon: string;
    iconSrc: string;
    input: string;
    ink?: string;
    muted?: string;
    /** Static box that still takes focus: the icon and placeholder hide and the caret shows (Figma Search 1219:11078). */
    focusState?: boolean;
  }
> = {
  raised: {
    box: 'h-control-compact w-search gap-4 rounded-search bg-card px-compact-x shadow-raised',
    icon: 'size-5',
    iconSrc: raisedSearchIcon,
    input: 'text-input placeholder:text-input-placeholder',
  },
  compact: {
    box: 'h-control-compact w-92.25 gap-3 rounded-search border border-ticket-control-border bg-ticket-control px-compact-x',
    icon: 'size-5',
    iconSrc: raisedSearchIcon,
    input: 'text-input placeholder:text-input-placeholder',
  },
  wide: {
    box: 'h-control-compact w-queue-search gap-2.5 rounded-search bg-card px-compact-x shadow-raised',
    icon: 'size-5',
    iconSrc: raisedSearchIcon,
    input: 'text-input placeholder:text-input-placeholder',
    muted: 'text-search-placeholder',
    focusState: true,
  },
  inset: {
    box: 'h-control-compact w-records-search grow gap-2.75 rounded-pill bg-surface px-compact-x shadow-inset-field',
    icon: 'size-5',
    iconSrc: insetSearchIcon,
    input: 'text-input placeholder:text-input-placeholder',
  },
  table: {
    box: 'h-control-compact w-81.5 gap-4 rounded-search bg-card px-compact-x shadow-raised',
    icon: 'size-5',
    iconSrc: raisedSearchIcon,
    input: 'text-input placeholder:text-input-placeholder',
  },
  pill: {
    box: 'h-control-compact w-173.25 gap-4.5 rounded-full border-2 border-navy bg-white px-compact-x',
    icon: 'size-5',
    iconSrc: pillSearchIcon,
    input: 'text-input placeholder:text-navy/40',
    ink: 'text-navy',
    muted: 'text-navy/40',
  },
};

/** Rounded search field with a magnifier: the standard 38px compact toolbar control. */
export function SearchInput({ placeholder, label, onSearch, value, variant = 'raised' }: SearchInputProps) {
  const styles = VARIANTS[variant];

  if (!onSearch && styles.focusState) {
    return (
      <label className={`group flex shrink-0 cursor-text items-center ${styles.box}`}>
        <img src={styles.iconSrc} alt="" className={`shrink-0 group-focus-within:hidden ${styles.icon}`} />
        <input
          type="search"
          aria-label={label}
          placeholder={placeholder}
          className={`min-w-0 flex-1 bg-transparent outline-none focus:placeholder:text-transparent ${styles.ink ?? 'text-ink'} ${styles.input}`}
        />
      </label>
    );
  }

  if (!onSearch) {
    return (
      <div className={`flex shrink-0 items-center ${styles.box}`}>
        <img src={styles.iconSrc} alt="" className={`shrink-0 ${styles.icon}`} />
        <span className={`truncate ${styles.muted ?? 'text-placeholder'} ${styles.input}`}>{placeholder}</span>
      </div>
    );
  }

  return (
    <label className={`flex shrink-0 items-center ${styles.box}`}>
      <img src={styles.iconSrc} alt="" className={`shrink-0 ${styles.icon}`} />
      <input
        type="search"
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onSearch(searchText.format(event.target.value))}
        className={`min-w-0 flex-1 bg-transparent outline-none ${styles.ink ?? 'text-ink'} ${styles.input}`}
      />
    </label>
  );
}
