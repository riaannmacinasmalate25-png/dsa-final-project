import { useContext, type ReactNode } from 'react';
import { NavLink } from 'react-router';
import { PageHeader } from '../../components/PageHeader';
import heroPhoto from '../../assets/auth/hero.png';
import { displayName, initials, type Profile } from '../auth/session';
import { RouteBaseContext } from '../../lib/routeBase';
import { ADMIN_ROUTES, MAYOR_ROUTES, ROUTES } from '../../routes';

const TAB = 'flex h-control-compact min-w-0 flex-1 items-center max-md:px-2 justify-center rounded-full type-button transition-colors';

/**
 * Frame shared by Edit Profile and Account Settings: the page header band, then the Sign In
 * page's hero photo under its navy overlay as a backdrop filling the rest of the page, with one
 * white card on top holding the account header, the pill tabs and the full-width form.
 */
export function AccountShell({
  user,
  title,
  subtitle,
  children,
}: {
  user: Profile;
  /** Page header title and subtitle, shown in the band under the top bar. */
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  const name = displayName(user);
  const base = useContext(RouteBaseContext);
  const routes = base === MAYOR_ROUTES.root ? MAYOR_ROUTES : base === ADMIN_ROUTES.root ? ADMIN_ROUTES : ROUTES;
  return (
    <>
      {/* On mobile the sticky page header from MobileLayout shows the title instead. */}
      <div className="max-md:hidden md:contents">
        <PageHeader title={title} subtitle={subtitle} />
      </div>
      <div className="relative isolate">
        <div aria-hidden className="absolute inset-0 -z-10 overflow-hidden bg-navy">
          <img src={heroPhoto} alt="" className="size-full object-cover" />
          <div className="absolute inset-0 bg-navy/80" />
          <div className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-b from-auth-fade/0 to-auth-fade/85" />
        </div>
        <div className="flex justify-center p-auth max-md:px-4 max-md:py-5">
          <div className="flex w-full max-w-200 min-w-0 flex-col gap-form-row rounded-2xl bg-white p-auth shadow-raised max-md:px-4 max-md:py-5">
            <div className="flex flex-wrap items-center gap-4 border-b border-auth-line pb-form-row max-md:gap-3">
              <span
                aria-hidden
                className="flex size-16 shrink-0 items-center justify-center rounded-full bg-navy font-heading text-2xl font-bold text-white"
              >
                {initials(user)}
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <p className="truncate font-heading text-xl leading-tight font-bold text-heading max-md:m-type-card-title">{name}</p>
                {name !== user.email && <p className="truncate type-subtitle text-auth-muted">{user.email}</p>}
              </div>
              <span className="shrink-0 rounded-full border border-auth-line bg-auth-tabs px-3.5 py-1.5 type-eyebrow text-navy max-md:max-w-full max-md:truncate">
                BARANGAY 1, BACACAY DRRMO OFFICIAL PORTAL
              </span>
            </div>
            <nav aria-label="Account pages" className="flex w-full rounded-full border border-auth-line bg-auth-tabs p-1">
              {[
                { to: routes.editProfile, label: 'Edit Profile' },
                { to: routes.accountSettings, label: 'Account Settings' },
              ].map((tab) => (
                <NavLink
                  key={tab.to}
                  to={tab.to}
                  replace
                  className={({ isActive }) =>
                    `${TAB} ${isActive ? 'bg-navy font-bold text-white' : 'text-auth-muted hover:text-ink'}`
                  }
                >
                  {tab.label}
                </NavLink>
              ))}
            </nav>
            {children}
          </div>
        </div>
      </div>
    </>
  );
}

/** Green confirmation or red error banner, in the Sign In page's notice style. */
export function Notice({ tone, children }: { tone: 'success' | 'error'; children: ReactNode }) {
  return tone === 'success' ? (
    <p role="status" className="rounded-lg border border-success/30 bg-success/10 px-row-x py-row-y type-subtitle text-success-deep">
      {children}
    </p>
  ) : (
    <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 px-row-x py-row-y type-subtitle text-danger">
      {children}
    </p>
  );
}

/** Outlined companion to the navy PrimaryButton (Cancel / Discard). */
export function SecondaryButton({ children, onClick, disabled }: { children: ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex h-control w-full cursor-pointer items-center justify-center rounded-lg max-md:m-btn max-md:h-auto border border-auth-input bg-white type-button text-ink transition-colors hover:bg-auth-tabs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy disabled:cursor-not-allowed disabled:opacity-50"
    >
      {children}
    </button>
  );
}
