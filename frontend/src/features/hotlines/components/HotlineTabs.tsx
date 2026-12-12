import { Link } from 'react-router';
import { HOTLINE_AGENCIES } from '../../../data/hotlines';
import { hotlinesPath, type HotlineAgency } from '../../../routes';
import { HotlineAgencyIcon } from './HotlineAgencyIcon';
import { useWithBase } from '../../../lib/routeBase';

interface HotlineTabsProps {
  active: HotlineAgency;
  returnTo?: string | null;
}

const TAB = 'flex h-hotline-tab flex-1 items-center justify-center gap-3.5 rounded-pill type-button shadow-card';

/** Police / Medical / Fire / Rescue / Barangay. Other tabs link to their route; the current tab has no action. */
export function HotlineTabs({ active, returnTo }: HotlineTabsProps) {
  const withBase = useWithBase();
  return (
    <nav aria-label="Hotline categories" className="flex gap-4.5">
      {HOTLINE_AGENCIES.map((agency) => {
        const isActive = agency.key === active;
        const content = (
          <>
            <HotlineAgencyIcon agency={agency.key} active={isActive} />
            {agency.label}
          </>
        );
        return isActive ? (
          <span key={agency.key} aria-current="page" className={`${TAB} bg-primary text-white`}>
            {content}
          </span>
        ) : (
          <Link
            key={agency.key}
            to={withBase(hotlinesPath(agency.key))}
            state={returnTo ? { returnTo } : undefined}
            className={`${TAB} bg-white text-primary hover:bg-card`}
          >
            {content}
          </Link>
        );
      })}
    </nav>
  );
}
