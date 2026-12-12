import { Link, NavLink } from 'react-router';
import heroPhoto from '../../../assets/auth/hero.png';
import logo from '../../../assets/auth/logo.png';
import { ROUTES } from '../../../routes';

/**
 * What SINAG is and whose it is, under the SINAG wordmark on Sign In and Registration (desktop and mobile).
 */
export const AUTH_DESCRIPTION =
  'The disaster preparedness and response portal of the Barangay 1 DRRM Office, Bacacay, Albay. Sign in or register your household for evacuation updates, relief and incident reports.';

/**
 * Left half of the Sign In and Registration frames: the hero photo under a navy overlay and
 * bottom fade, the SINAG DRRM brand, and the portal badge and headline. Pinned while the form scrolls.
 */
export function AuthHero({ about = false }: { about?: boolean }) {
  return (
    <aside className="relative h-full min-w-0 flex-1 overflow-hidden bg-navy">
      <img src={heroPhoto} alt="" className="absolute inset-0 size-full object-cover" />
      <div className="absolute inset-0 bg-navy/80" />
      <div className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-b from-auth-fade/0 to-auth-fade/85" />

      <div className="absolute top-auth left-auth flex items-center gap-4">
        {/* Not in Figma: back to the home page, beside the logo. */}
        <Link
          to={ROUTES.dashboard}
          aria-label="Back to home"
          className="flex size-10 items-center justify-center rounded-full border border-white/35 bg-white/12 text-white transition-colors hover:bg-white/24 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <svg aria-hidden viewBox="0 0 18 18" fill="none" className="size-5.5">
            <path d="M15 9H3.5M8.5 4L3.5 9L8.5 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
        <Link to={ROUTES.dashboard} className="flex items-center gap-3 text-white" aria-label="SINAG home">
          <img src={logo} alt="" className="size-12 object-contain" />
          <span className="flex flex-col font-heading">
            <span className="text-display">SINAG</span>
            <span className="mt-1 max-w-140 font-sans text-[17px] leading-[1.5] font-normal text-white/85">{AUTH_DESCRIPTION}</span>
          </span>
        </Link>
      </div>

      <div className="absolute right-auth bottom-auth left-auth flex flex-col items-start gap-5">
        <span className="rounded-full border border-white/35 bg-white/12 px-3.5 py-1.5 type-eyebrow text-white">
          BARANGAY 1, BACACAY DRRMO OFFICIAL PORTAL
        </span>
        <p className="max-w-160 font-heading text-[52px] leading-[1.1] font-bold tracking-[-0.02em] text-white">
          Guiding Communities Through Every Disaster.
        </p>
        {about && (
          <p className="max-w-150 type-subtitle text-white/85">
            SINAG is the disaster risk reduction and management system of Barangay 1, Bacacay, Albay. It is made for the
            residents of Barangay 1: register your household to receive evacuation plans, hazard and weather alerts, to
            report incidents, and to line up for relief goods in a fair, priority-based queue.
          </p>
        )}
      </div>
    </aside>
  );
}

const TAB = 'flex h-control-compact flex-1 items-center justify-center rounded-full type-button transition-colors';

/** Sign In / Register pill tabs at the top of the form panel. */
export function AuthTabs() {
  return (
    <nav aria-label="Account" className="flex w-full rounded-full border border-auth-line bg-auth-tabs p-1">
      {[
        { to: ROUTES.signIn, label: 'Sign In' },
        { to: ROUTES.register, label: 'Register' },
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
  );
}

/** Centered display title (28px Inter) and grey subtitle under the tabs. */
export function AuthHeading({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="flex flex-col items-center gap-1.5 text-center">
      <h1 className="type-display text-heading">{title}</h1>
      <p className="type-subtitle">{subtitle}</p>
    </div>
  );
}

/** "Don't have an account? Register" line under the primary button. */
export function SwitchLink({ prompt, label, to }: { prompt: string; label: string; to: string }) {
  return (
    <p className="flex justify-center gap-1 type-subtitle">
      <span className="text-auth-muted">{prompt}</span>
      <Link to={to} replace className="font-medium text-ink underline decoration-from-font underline-offset-2 hover:opacity-80">
        {label}
      </Link>
    </p>
  );
}
