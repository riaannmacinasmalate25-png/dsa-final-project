import { useEffect } from 'react';
import { SyncedRouterProvider } from '../components/SyncedRouterProvider';
import { createMobileRouter } from './mobileRouter';

let mobileRouter: ReturnType<typeof createMobileRouter> | undefined;

/** Created on first use, so desktop-only visits never build the mobile router. */
const getMobileRouter = () => (mobileRouter ??= createMobileRouter());

/** Mobile view entry, shown below 768px wide. */
export function MobileApp() {
  // Turns on the mobile type and form defaults in index.css (html.m-app). On <html> rather than a
  // wrapper so pop-ups portalled to <body> get them too; removed when the desktop view takes over.
  useEffect(() => {
    document.documentElement.classList.add('m-app');
    return () => document.documentElement.classList.remove('m-app');
  }, []);
  return <SyncedRouterProvider router={getMobileRouter()} />;
}
