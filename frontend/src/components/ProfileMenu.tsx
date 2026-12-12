import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import userCircle from '../assets/admin/user-circle.svg';
import { displayName, signOut, useSession } from '../features/auth/session';
import { ADMIN_ROUTES, ROUTES, type AccountRoutes } from '../routes';

/** How long the menu waits before closing after the pointer leaves, so crossing the gap doesn't close it. */
const CLOSE_DELAY_MS = 150;

const ITEM =
  'flex w-full cursor-pointer items-center gap-3 px-row-x py-compact-y text-left type-nav text-navy outline-none hover:bg-surface focus-visible:bg-surface';

/**
 * Circular profile icon at the right of the logged-in top bar. Opens the Admin or Mayor Dashboard, Edit Profile,
 * Account Settings (of the view it sits in), Change to public view (admins in the admin view) and Log out on hover, on click or tap, and from the keyboard (Enter, Space or Arrow Down).
 */
export function ProfileMenu({ routes }: { routes: AccountRoutes }) {
  const session = useSession();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // True while the menu is open only because the mouse is over it. A click then keeps it open instead of
  // toggling it shut (hover opens it a moment before the click, so a plain toggle closed it again).
  const openedByHover = useRef(false);
  const menuId = useId();

  const cancelClose = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = null;
  };
  const openNow = () => {
    cancelClose();
    setOpen(true);
  };
  const closeSoon = () => {
    cancelClose();
    closeTimer.current = setTimeout(() => setOpen(false), CLOSE_DELAY_MS);
  };
  const close = (refocus = false) => {
    cancelClose();
    openedByHover.current = false;
    setOpen(false);
    if (refocus) button.current?.focus();
  };

  useEffect(() => cancelClose, []);

  useEffect(() => {
    if (!open) return;
    const onDown = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) close();
    };
    window.addEventListener('pointerdown', onDown);
    return () => window.removeEventListener('pointerdown', onDown);
  }, [open]);

  const items = () => Array.from(root.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);

  const focusItem = (index: number) => {
    const all = items();
    all[(index + all.length) % all.length]?.focus();
  };

  const onButtonKey = (event: KeyboardEvent) => {
    if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      openNow();
      requestAnimationFrame(() => focusItem(0));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      openNow();
      requestAnimationFrame(() => focusItem(-1));
    } else if (event.key === 'Escape') {
      close();
    }
  };

  const onMenuKey = (event: KeyboardEvent) => {
    const current = items().indexOf(document.activeElement as HTMLElement);
    if (event.key === 'ArrowDown') focusItem(current + 1);
    else if (event.key === 'ArrowUp') focusItem(current - 1);
    else if (event.key === 'Home') focusItem(0);
    else if (event.key === 'End') focusItem(-1);
    else if (event.key === 'Escape') close(true);
    else if (event.key === 'Tab') close();
    else return;
    event.preventDefault();
  };

  const logOut = () => {
    close();
    // Ending the session returns to the public bar; RequireSession sends logged-in pages Home.
    signOut();
    void navigate(ROUTES.dashboard, { replace: true });
  };

  if (!session) return null;
  const { user } = session;
  // Admins in the admin view can switch to the public pages while staying logged in.
  // From there this menu's Admin Dashboard item brings them back.
  const inAdminView = session.role === 'ADMIN' && (pathname === ADMIN_ROUTES.root || pathname.startsWith(`${ADMIN_ROUTES.root}/`));

  return (
    <div
      ref={root}
      className="relative"
      onPointerEnter={(event) => {
        if (event.pointerType !== 'mouse') return;
        if (!open) openedByHover.current = true;
        openNow();
      }}
      onPointerLeave={(event) => event.pointerType === 'mouse' && closeSoon()}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) close();
      }}
    >
      <button
        ref={button}
        type="button"
        aria-label={`Account menu for ${displayName(user)}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => {
          if (open && !openedByHover.current) close();
          else openNow();
          openedByHover.current = false;
        }}
        onKeyDown={onButtonKey}
        className={`flex cursor-pointer rounded-full transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${open ? 'opacity-80' : ''}`}
      >
        <img src={userCircle} alt="" width={32} height={32} />
      </button>
      {open && (
        // pt-3 instead of a margin keeps the hover area unbroken between the icon and the menu.
        <div className="absolute top-full right-0 z-50 pt-3">
          <div
            id={menuId}
            role="menu"
            aria-label="Account"
            onKeyDown={onMenuKey}
            className="w-64 overflow-hidden rounded-card border border-catalog-border bg-white py-1 shadow-raised"
          >
            <div className="border-b border-auth-line px-row-x pt-2 pb-3" role="none">
              <p className="truncate type-label text-ink">{displayName(user)}</p>
              {displayName(user) !== user.email && <p className="truncate type-caption text-auth-muted">{user.email}</p>}
            </div>
            {routes.dashboard !== ROUTES.dashboard && (
              <Link role="menuitem" to={routes.dashboard} onClick={() => close()} className={ITEM}>
                <MenuIcon d="M3 11l9-7 9 7M5 10v10h5v-6h4v6h5V10" />
                {routes.dashboard.startsWith('/mayor') ? 'Mayor Dashboard' : 'Admin Dashboard'}
              </Link>
            )}
            {routes.dashboard !== ROUTES.dashboard && (
              <Link role="menuitem" to={ROUTES.dashboard} onClick={() => close()} className={ITEM}>
                <MenuIcon d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />
                Public Dashboard
              </Link>
            )}
            <Link role="menuitem" to={routes.editProfile} onClick={() => close()} className={ITEM}>
              <MenuIcon d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0" />
              Edit Profile
            </Link>
            <Link role="menuitem" to={routes.accountSettings} onClick={() => close()} className={ITEM}>
              <MenuIcon d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.4-3a7.4 7.4 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14.5 3h-5l-.4 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2l.4 2.6h5l.4-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2Z" />
              Account Settings
            </Link>
            <div className="my-1 h-px bg-auth-line" role="none" />
            {inAdminView && (
              <Link role="menuitem" to={ROUTES.dashboard} onClick={() => close()} className={ITEM}>
                <MenuIcon d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />
                Change to public view
              </Link>
            )}
            <button type="button" role="menuitem" onClick={logOut} className={`${ITEM} text-danger`}>
              <MenuIcon d="M15 17l5-5-5-5M20 12H9M12 21H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h7" />
              Log out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function MenuIcon({ d }: { d: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="none" className="size-5 shrink-0">
      <path d={d} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
