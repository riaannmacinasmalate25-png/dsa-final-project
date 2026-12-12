import { NavLink, Outlet } from 'react-router';
import { INVENTORY_TABS, type InventoryTab } from '../../../data/admin/inventory';
import { ToastProvider } from '../../../features/admin/inventory/toast/ToastProvider';

/**
 * Mobile Inventory shell: Dashboard / Items / Bundles / Log tabs under the app bar
 * (Figma Inventory tabs, Mobile · Dashboard 1733:17929), then the routed tab. The Mayor view passes its own /mayor tabs.
 */
export function MobileInventoryLayout({ tabs = INVENTORY_TABS }: { tabs?: readonly InventoryTab[] }) {
  return (
    <div className="flex flex-1 flex-col bg-inv-page">
      <nav aria-label="Inventory" className="flex gap-1 border border-mobile-tab-border bg-white px-2.25 py-2">
        {tabs.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            className={({ isActive }) =>
              `flex min-h-12.75 flex-1 flex-col items-center gap-0.75 rounded-card px-0.75 py-1.25 text-inv-2xs ${
                isActive ? 'bg-mobile-tab-active font-bold text-navy' : 'font-medium text-mobile-tab-text'
              }`
            }
          >
            <img src={tab.icon} alt="" className="size-5.25" />
            {tab.label}
          </NavLink>
        ))}
      </nav>
      <div className="flex flex-1 flex-col gap-4 px-4 py-5">
        <ToastProvider>
          <Outlet />
        </ToastProvider>
      </div>
    </div>
  );
}
