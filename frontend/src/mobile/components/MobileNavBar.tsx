import { useContext } from 'react';
import { NavAccount } from '../../components/NavAccount';
import { RouteBaseContext } from '../../lib/routeBase';
import { ADMIN_ROUTES, MAYOR_ROUTES } from '../../routes';
import { HamburgerIcon } from './HamburgerIcon';
import { MobileBrand } from './MobileBrand';

/** Toggle button spot shared by the bar's hamburger and the open menu's X, so the X lands where the hamburger was. */
export const MENU_TOGGLE_CLASS =
  'flex shrink-0 cursor-pointer items-center justify-center focus-visible:outline-2 focus-visible:outline-white';

interface MobileNavBarProps {
  onOpenMenu: () => void;
}

/**
 * Top app bar shown on every mobile screen (Figma Nav Bar 1713:11127): the hamburger left of the SINAG logo,
 * and at the right the desktop bar's Log in button, or its profile icon and menu once logged in.
 */
export function MobileNavBar({ onOpenMenu }: MobileNavBarProps) {
  // Admin and Mayor screens open their own Edit Profile and Account Settings, as on desktop.
  const base = useContext(RouteBaseContext);
  const routes = base === ADMIN_ROUTES.root ? ADMIN_ROUTES : base === MAYOR_ROUTES.root ? MAYOR_ROUTES : undefined;
  return (
    <header className="sticky top-0 z-40 flex h-mobile-bar shrink-0 items-center justify-between gap-3 bg-navy px-4">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Open menu"
          aria-haspopup="dialog"
          className={`${MENU_TOGGLE_CLASS} h-full`}
        >
          <HamburgerIcon />
        </button>
        <MobileBrand />
      </div>
      <NavAccount routes={routes} />
    </header>
  );
}
