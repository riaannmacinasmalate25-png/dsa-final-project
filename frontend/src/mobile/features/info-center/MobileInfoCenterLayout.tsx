import { Outlet } from 'react-router';
import { MobileInfoTabs } from './components/MobileInfoTabs';

/**
 * Every mobile Information Center screen: the topic tabs, then the current view.
 * The mobile Figma (2554:*) gives its own text sizes, so this layout does not use the desktop
 * info-center-text shrink.
 */
export function MobileInfoCenterLayout() {
  return (
    <div className="flex flex-1 flex-col">
      <MobileInfoTabs />
      <Outlet />
    </div>
  );
}
