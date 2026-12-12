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
      <span className="ml-2 min-w-0 flex-1 font-sans text-mobile-nav font-medium">{label}</span>
      {expanded !== undefined && (
        <img
          src={chevronDown}
          alt=""
          className={`size-7.5 shrink-0 transition-transform ${expanded ? 'rotate-180' : ''}`}
        />
      )}
    </>
  );
}
