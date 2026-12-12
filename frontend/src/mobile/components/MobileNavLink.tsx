import { Link } from 'react-router';
import type { MobileNavEntry } from '../data/mobileNavigation';
import { MobileNavRowContent } from './MobileNavRowContent';
import { NAV_ROW, rowState } from './navRowStyles';

interface MobileNavLinkProps {
  entry: MobileNavEntry;
  active: boolean;
  onNavigate: () => void;
}

/** Top-level page row (Figma Nav Item, Type=Link): Home, Evacuation Plans, Historical Records. */
export function MobileNavLink({ entry, active, onNavigate }: MobileNavLinkProps) {
  return (
    <Link
      to={entry.to}
      onClick={onNavigate}
      aria-current={active ? 'page' : undefined}
      className={`${NAV_ROW} ${rowState(active)}`}
    >
      <MobileNavRowContent label={entry.label} active={active} />
    </Link>
  );
}
