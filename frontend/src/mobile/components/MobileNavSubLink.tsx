import { Link } from 'react-router';
import type { MobileNavSubItem } from '../data/mobileNavigation';
import { NavIndicator } from './NavIndicator';
import { NAV_SUB_ROW, rowState } from './navRowStyles';

interface MobileNavSubLinkProps {
  item: MobileNavSubItem;
  active: boolean;
  onNavigate: () => void;
}

/** Indented dropdown child (Figma Nav Item, Type=Sub), e.g. New Report or Typhoon. */
export function MobileNavSubLink({ item, active, onNavigate }: MobileNavSubLinkProps) {
  return (
    <Link
      to={item.to}
      onClick={onNavigate}
      aria-current={active ? 'page' : undefined}
      className={`${NAV_SUB_ROW} ${rowState(active)}`}
    >
      <NavIndicator active={active} size="sub" />
      <span className={`min-w-0 flex-1 m-type-nav ${active ? 'font-bold' : ''}`}>{item.label}</span>
    </Link>
  );
}
