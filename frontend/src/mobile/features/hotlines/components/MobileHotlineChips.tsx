import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { HOTLINE_AGENCIES } from '../../../../data/hotlines';
import { hotlinesPath, type HotlineAgency } from '../../../../routes';
import { useWithBase } from '../../../../lib/routeBase';

const CHIP = 'm-chip shrink-0 border-2';

/** Police / Medical / Fire / Rescue / Barangay chips in a sideways scroller. The current chip scrolls into view. */
export function MobileHotlineChips({ active, returnTo }: { active: HotlineAgency; returnTo?: string | null }) {
  const activeRef = useRef<HTMLSpanElement>(null);
  const withBase = useWithBase();

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [active]);

  return (
    <nav aria-label="Hotline categories" className="-mx-3.5 overflow-x-auto px-3.5 [scrollbar-width:none]">
      <div className="flex h-mobile-chip-h w-max items-center gap-2">
        {HOTLINE_AGENCIES.map((agency) =>
          agency.key === active ? (
            <span key={agency.key} ref={activeRef} aria-current="page" className={`${CHIP} border-navy bg-navy text-white`}>
              {agency.label}
            </span>
          ) : (
            <Link
              key={agency.key}
              to={withBase(hotlinesPath(agency.key))}
              state={returnTo ? { returnTo } : undefined}
              className={`${CHIP} border-surface bg-white text-navy`}
            >
              {agency.label}
            </Link>
          ),
        )}
      </div>
    </nav>
  );
}
