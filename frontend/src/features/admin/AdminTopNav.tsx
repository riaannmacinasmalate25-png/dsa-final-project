import { Link, NavLink } from 'react-router';
import logo from '../../assets/sidebar/logo.png';
import chevron from '../../assets/admin/nav-chevron.svg';
import { NAV_LINK_CLASS, NavMenu } from '../../components/TopNav';
import { ProfileMenu } from '../../components/ProfileMenu';
import { ADMIN_TOP_NAV_LINKS, INVENTORY_MENU } from '../../data/navigation';
import { ADMIN_ROUTES } from '../../routes';
import { BarangayLabel } from '../../components/BarangayLabel';

/** Figma's 13x8 chevron is the 8x13 arrow turned to point down; it flips up while the menu is open. */
const CHEVRON = { src: chevron, className: 'mx-1 rotate-90', openClassName: 'mx-1 -rotate-90' };

/**
 * Admin top bar on every admin page (Figma 2370:7471 / 2370:7488, with the "Inventory"
 * label 2370:7487 / 2370:7504 and its chevron 2370:7485 / 2370:7502). Links: Home, Evacuation
 * Plans, Incident Report, then Inventory. This is the logged-in bar: the public
 * TopNav renders it too while someone is logged in. The profile icon opens the account menu.
 */
export function AdminTopNav() {
  return (
    <header className="relative z-40 flex h-top-nav shrink-0 items-center justify-between bg-navy px-8">
      <nav aria-label="Admin" className="flex items-center gap-10">
        <Link to={ADMIN_ROUTES.dashboard} className="flex items-center" aria-label="SINAG admin home">
          <img src={logo} alt="" className="size-8.75 object-cover" />
          <span className="font-brand text-2xl leading-normal text-white">SINAG</span>
          <BarangayLabel />
        </Link>
        <ul className="flex items-center gap-8">
          {ADMIN_TOP_NAV_LINKS.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.to === ADMIN_ROUTES.dashboard}
                className={({ isActive }) => `${NAV_LINK_CLASS} ${isActive ? 'font-bold underline underline-offset-8' : ''}`}
              >
                {item.label}
              </NavLink>
            </li>
          ))}
          <li>
            <NavMenu label="Inventory" chevron={CHEVRON} items={INVENTORY_MENU} activePath={ADMIN_ROUTES.inventory} />
          </li>
        </ul>
      </nav>
      <ProfileMenu routes={ADMIN_ROUTES} />
    </header>
  );
}
