import chevronDown from '../assets/chevron-down.svg';
import { NavIndicator } from './NavIndicator';

interface MobileNavRowContentProps {
  label: string;
  active: boolean;
  /** Dropdown rows show a chevron: down when closed, up when open. */
  expanded?: boolean;
}

/** Indicator, label and optional chevron of a top-level menu row (no icons on mobile). */
export function MobileNavRowContent({ label, active, expanded }: MobileNavRowContentProps) {
  return (
    <>
      <NavIndicator active={active} />
      <span className={`min-w-0 flex-1 m-type-nav ${active ? 'font-bold' : ''}`}>{label}</span>
      {expanded !== undefined && (
        <img
          src={chevronDown}
          alt=""
          className={`size-6 shrink-0 transition-transform ${expanded ? 'rotate-180' : ''}`}
        />
      )}
    </>
  );
}
