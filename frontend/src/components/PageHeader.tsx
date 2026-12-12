import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router';

interface PageHeaderProps {
  title: string;
  subtitle: ReactNode;
  /** Optional element at the right end of the band. */
  aside?: ReactNode;
}

/** Scrolled past this many pixels, the header shrinks to its title. */
const COMPACT_AT = 48;
/** Back above this many pixels, it opens again. The gap keeps it from flickering while it changes height. */
const EXPAND_AT = 8;
/** Pages that can scroll less than this keep the full header, so shrinking it can't undo the scroll. */
const MIN_SCROLL_ROOM = 64;
/** A scrolling list inside the page this tall or taller (a ticket list, a table) also shrinks the header. */
const MIN_INNER_HEIGHT = 200;

const scrollsY = (element: HTMLElement) => /(auto|scroll)/.test(getComputedStyle(element).overflowY);

/**
 * True once the page the header sits in (its nearest scrolling ancestor, the app's main area) is scrolled down,
 * or a large list inside it is: many desktop pages fit the window and scroll only their lists.
 */
function useCompactOnScroll() {
  const { pathname } = useLocation();
  const ref = useRef<HTMLElement>(null);
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    let scroller = ref.current?.parentElement ?? null;
    while (scroller && !scrollsY(scroller)) scroller = scroller.parentElement;
    if (!scroller) return;
    const page = scroller;
    let frame = 0;
    let innerY = 0;
    const update = () => {
      frame = 0;
      const y = page.scrollTop;
      const room = page.scrollHeight - page.clientHeight;
      setCompact((was) =>
        was ? Math.max(y, innerY) > EXPAND_AT : (y > COMPACT_AT && room > MIN_SCROLL_ROOM) || innerY > COMPACT_AT,
      );
    };
    const onScroll = (event: Event) => {
      const target = event.target;
      if (target !== page && target instanceof HTMLElement && target.clientHeight >= MIN_INNER_HEIGHT && target.scrollHeight > target.clientHeight) {
        innerY = target.scrollTop;
      }
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    // Capture, since a scroll inside a list does not bubble up to the page.
    page.addEventListener('scroll', onScroll, { passive: true, capture: true });
    return () => {
      page.removeEventListener('scroll', onScroll, { capture: true });
      if (frame) cancelAnimationFrame(frame);
    };
  }, [pathname]);
  return { ref, compact };
}

/**
 * White page header band under the top nav (Figma 2066:18632).
 * Standard: min-height 96px, 20px vertical padding and the shared 48px outer edge.
 * It sticks to the top of the page; once the page scrolls it shrinks to the title alone, as on mobile,
 * and the subtitle comes back at the top of the page.
 */
export function PageHeader({ title, subtitle, aside }: PageHeaderProps) {
  const { ref, compact } = useCompactOnScroll();
  return (
    <header
      ref={ref}
      data-compact={compact || undefined}
      className={`sticky top-0 z-15 flex shrink-0 items-center justify-between gap-section border-b border-page-rule bg-white page-gutter transition-[min-height,padding,box-shadow] duration-200 ease-out ${
        compact ? 'min-h-0 py-3 shadow-raised' : 'min-h-page-header py-page-header-y'
      }`}
    >
      <div className="flex flex-col">
        <h1 className="type-page-title">{title}</h1>
        {/* The grid row folds the subtitle to 0 height, so it animates without a measured height. */}
        <div
          aria-hidden={compact || undefined}
          className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
            compact ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr] opacity-100'
          }`}
        >
          <div className="overflow-hidden">
            <p className="pt-1 type-subtitle">{subtitle}</p>
          </div>
        </div>
      </div>
      {aside}
    </header>
  );
}
