import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import type { MobileNavEntry } from '../data/mobileNavigation';
import { findActiveSubItem, isEntryActive } from '../data/activeNav';
import { CloseIcon } from './CloseIcon';
import { MobileBrand } from './MobileBrand';
import { MENU_TOGGLE_CLASS } from './MobileNavBar';
import { MobileNavGroup } from './MobileNavGroup';
import { MobileNavLink } from './MobileNavLink';

interface MobileMenuProps {
  nav: readonly MobileNavEntry[];
  onClose: () => void;
}

/**
 * Full-screen navigation menu (Figma Sidebar Navigation 1710:15312).
 * One dropdown is open at a time; it starts on the group of the current page.
 * Choosing a page, the X button or Escape closes the menu.
 */
export function MobileMenu({ nav, onClose }: MobileMenuProps) {
  const { pathname } = useLocation();
  const [expanded, setExpanded] = useState<string | null>(
    () => nav.find((entry) => entry.children && isEntryActive(entry, pathname))?.to ?? null,
  );
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  return (
    <div role="dialog" aria-modal="true" aria-label="Menu" className="fixed inset-0 z-50 overflow-y-auto bg-navy">
      <div className="sticky top-0 z-10 flex h-mobile-bar items-center gap-3 bg-navy px-4 shadow-raised">
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close menu"
          className={`${MENU_TOGGLE_CLASS} h-full w-mobile-menu-bar`}
        >
          <CloseIcon />
        </button>
        <MobileBrand />
      </div>

      <nav aria-label="Main" className="pt-9 pb-6">
        <ul className="flex flex-col gap-[11px]">
          {nav.map((entry) => {
            const active = isEntryActive(entry, pathname);
            const { children } = entry;
            return (
              <li key={entry.to}>
                {children ? (
                  <MobileNavGroup
                    entry={{ ...entry, children }}
                    active={active}
                    activeItem={active ? findActiveSubItem(children, pathname) : undefined}
                    expanded={expanded === entry.to}
                    onToggle={() => setExpanded((open) => (open === entry.to ? null : entry.to))}
                    onNavigate={onClose}
                  />
                ) : (
                  <MobileNavLink entry={entry} active={active} onNavigate={onClose} />
                )}
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
