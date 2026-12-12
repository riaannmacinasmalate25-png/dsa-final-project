import { useCallback, useState } from 'react';
import { Outlet } from 'react-router';
import { RouteBaseContext } from '../../lib/routeBase';
import { MobileMenu } from '../components/MobileMenu';
import { MobileNavBar } from '../components/MobileNavBar';
import { MobileStickyPageHeader } from '../components/MobileStickyPageHeader';
import { MOBILE_NAV, type MobileNavEntry } from '../data/mobileNavigation';

interface MobileLayoutProps {
  /** Menu rows; the admin view passes its own list with Inventory. */
  nav?: readonly MobileNavEntry[];
  /** "/admin" in the admin view, so shared screens keep their links under /admin. */
  routeBase?: string;
}

/** Shell for every mobile screen: top app bar, the sticky page header, full-screen menu and the routed screen. */
export function MobileLayout({ nav = MOBILE_NAV, routeBase = '' }: MobileLayoutProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  return (
    <div className="flex min-h-dvh flex-col bg-surface">
      <MobileNavBar onOpenMenu={() => setMenuOpen(true)} />
      <RouteBaseContext value={routeBase}>
        <MobileStickyPageHeader />
        <main className="flex flex-1 flex-col">
          <Outlet />
        </main>
      </RouteBaseContext>
      {menuOpen && <MobileMenu nav={nav} onClose={closeMenu} />}
    </div>
  );
}
