import { useContext, useEffect, useState } from 'react';
import { useLocation } from 'react-router';
import { RouteBaseContext } from '../../lib/routeBase';
import { mobilePageHeader } from '../data/mobilePageHeaders';

/** Scrolled past this many pixels, the header shrinks to its title. */
const COMPACT_AT = 48;
/** Back above this many pixels, it opens again. The gap keeps it from flickering while it changes height. */
const EXPAND_AT = 8;
/** Pages that can scroll less than this keep the full header, so shrinking it can't undo the scroll. */
const MIN_SCROLL_ROOM = 140;

function useCompactOnScroll(pathname: string) {
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    let frame = 0;
    // Some pages scroll a list inside the page (the evacuation centers): that counts as scrolling too.
    let innerY = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const room = document.documentElement.scrollHeight - window.innerHeight;
      setCompact((was) =>
        was ? Math.max(y, innerY) > EXPAND_AT : (y > COMPACT_AT && room > MIN_SCROLL_ROOM) || innerY > COMPACT_AT,
      );
    };
    const onScroll = (event: Event) => {
      const target = event.target;
      if (target instanceof HTMLElement && target.scrollHeight > target.clientHeight) innerY = target.scrollTop;
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    // Capture, since a scroll inside an element does not bubble to the window.
    document.addEventListener('scroll', onScroll, { passive: true, capture: true });
    return () => {
      document.removeEventListener('scroll', onScroll, { capture: true });
      if (frame) cancelAnimationFrame(frame);
    };
  }, [pathname]);
  return compact;
}

/**
 * Page header under the mobile top bar, on every mobile page: the page title and a one-line description
 * that names Barangay 1, Bacacay. It sticks under the bar; once the page scrolls it shrinks to the title alone,
 * and the description comes back at the top of the page.
 */
export function MobileStickyPageHeader() {
  const { pathname } = useLocation();
  const base = useContext(RouteBaseContext);
  const { title, description } = mobilePageHeader(pathname, base);
  const compact = useCompactOnScroll(pathname);

  return (
    <header
      data-compact={compact || undefined}
      className={`sticky top-mobile-bar z-30 shrink-0 border-b border-page-rule bg-white px-(--m-page-x) transition-[padding,box-shadow] duration-200 ease-out ${
        compact ? 'py-2.5 shadow-raised' : 'pt-4 pb-3.5'
      }`}
    >
      <h1 className={`text-heading uppercase m-type-page-title transition-[font-size] duration-200 ${compact ? 'text-base!' : ''}`}>
        {title}
      </h1>
      {/* The grid row folds the description to 0 height, so it animates without a measured height. */}
      <div
        className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
          compact ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr] opacity-100'
        }`}
        aria-hidden={compact || undefined}
      >
        <p className="overflow-hidden text-subtitle-ink m-type-subtitle">
          <span className="block pt-0.5">{description}</span>
        </p>
      </div>
    </header>
  );
}
