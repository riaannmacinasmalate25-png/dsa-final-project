import { useEffect } from 'react';
import { Link, useLocation } from 'react-router';
import heroPhoto from '../../../assets/auth/hero.png';
import logo from '../../../assets/auth/logo.png';
import { AUTH_DESCRIPTION, AuthTabs } from '../../../features/auth/components/AuthChrome';
import { RegisterForm } from '../../../features/auth/RegisterForm';
import { SignInForm } from '../../../features/auth/SignInForm';
import { ROUTES } from '../../../routes';

/**
 * Sign In and Registration on mobile, opened from the top bar's Log in. The same forms and tabs as desktop,
 * drawn at phone width: the desktop hero photo under its navy overlay as the backdrop, back arrow and brand
 * at the top, then the form in one white card that scrolls with the page.
 */
export function MobileAuthPage({ mode }: { mode: 'sign-in' | 'register' }) {
  const location = useLocation();
  const registered = (location.state as { registered?: string } | null)?.registered;

  // Switching tabs starts the new form at the top.
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [mode]);

  return (
    <div className="relative isolate min-h-dvh">
      <div aria-hidden className="fixed inset-0 -z-10 overflow-hidden bg-navy">
        <img src={heroPhoto} alt="" className="size-full object-cover" />
        <div className="absolute inset-0 bg-navy/80" />
      </div>
      <div className="flex items-center gap-3 px-4 pt-5 pb-4">
        <Link
          to={ROUTES.dashboard}
          aria-label="Back to home"
          className="flex size-10 shrink-0 items-center justify-center rounded-full border border-white/35 bg-white/12 text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <svg aria-hidden viewBox="0 0 18 18" fill="none" className="size-5.5">
            <path d="M15 9H3.5M8.5 4L3.5 9L8.5 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
        <Link to={ROUTES.dashboard} className="flex items-center gap-2 text-white" aria-label="SINAG home">
          <img src={logo} alt="" className="size-10 object-contain" />
          <span className="font-heading text-2xl leading-none font-bold">SINAG</span>
        </Link>
      </div>
      {/* Replaces the old "DRRM" line under SINAG: what the portal is and whose it is. */}
      <p className="px-4 pb-4 type-caption text-white/85">{AUTH_DESCRIPTION}</p>
      <div className="px-4 pb-8">
        <div className="flex flex-col gap-form-row rounded-2xl bg-white p-5 shadow-raised">
          <AuthTabs />
          {mode === 'sign-in' ? (
            <SignInForm notice={registered ? `Account created for ${registered}. Sign in to continue.` : undefined} />
          ) : (
            <RegisterForm />
          )}
        </div>
      </div>
    </div>
  );
}
