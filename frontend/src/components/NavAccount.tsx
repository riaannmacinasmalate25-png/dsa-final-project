import { Link } from 'react-router';
import { useSession } from '../features/auth/session';
import { ADMIN_ROUTES, MAYOR_ROUTES, ROUTES, type AccountRoutes } from '../routes';
import { ProfileMenu } from './ProfileMenu';

/** Account pages of the signed-in role: the admin, Mayor or public Edit Profile and Account Settings. */
const routesForRole = (role: string | undefined): AccountRoutes =>
  role === 'ADMIN' ? ADMIN_ROUTES : role === 'MAYOR' ? MAYOR_ROUTES : ROUTES;

/**
 * Right side of the top bar, shared by the desktop and mobile bars: Log in when logged out,
 * the circular profile icon and its menu when logged in.
 * `routes` pins the account pages of the view the bar belongs to; by default they follow the signed-in role.
 */
export function NavAccount({ routes }: { routes?: AccountRoutes }) {
  const session = useSession();
  if (session) return <ProfileMenu routes={routes ?? routesForRole(session.role)} />;
  return (
    <Link
      to={ROUTES.signIn}
      className="flex h-control-compact shrink-0 items-center rounded-nav border border-white/70 px-compact-x type-button whitespace-nowrap text-white max-md:m-btn-compact transition-colors hover:bg-nav-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
    >
      Log in
    </Link>
  );
}
