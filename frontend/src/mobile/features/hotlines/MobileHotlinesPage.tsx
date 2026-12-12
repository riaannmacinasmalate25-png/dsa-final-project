import { Link, Navigate, useLocation, useParams } from 'react-router';
import { HOTLINE_AGENCIES, isHotlineAgency } from '../../../data/hotlines';
import { useHotlineSearch } from '../../../features/hotlines/useHotlineSearch';
import { getIncidentReturnTo } from '../../../features/incident-report/IncidentReportLayout';
import { hotlinesPath } from '../../../routes';
import { MobileHotlineCard } from './components/MobileHotlineCard';
import { MobileHotlineChips } from './components/MobileHotlineChips';
import { MobileHotlinesHeader } from './components/MobileHotlinesHeader';
import { useWithBase } from '../../../lib/routeBase';
import { useHotlines } from '../../../features/hotlines/useHotlines';

/**
 * Hotlines on mobile. One page for all five agencies; /hotlines/:agency picks the chip and list, like desktop.
 * Typing in the search box lists matching hotlines from every category; choosing a chip clears the search.
 */
export function MobileHotlinesPage() {
  const { agency } = useParams();
  const withBase = useWithBase();
  const returnTo = (useLocation().state as { returnTo?: string } | null)?.returnTo ?? getIncidentReturnTo();
  const { query, setQuery, results } = useHotlineSearch(agency);
  const tabHotlines = useHotlines(agency);
  if (!isHotlineAgency(agency)) return <Navigate to={withBase(hotlinesPath('police'))} replace />;

  const label = HOTLINE_AGENCIES.find((item) => item.key === agency)?.label ?? '';
  const cards = results ?? tabHotlines.map((hotline) => ({ hotline, agencyLabel: label }));
  const shownQuery = query.trim();

  return (
    <div className="flex flex-1 flex-col bg-white px-3.5 pt-2.25 pb-4">
      {returnTo && (
        <div className="mb-2.5">
          <Link
            to={returnTo}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3 text-xs font-bold text-card shadow-raised hover:brightness-110"
          >
            <span aria-hidden="true">←</span> Back to Incident Report
          </Link>
        </div>
      )}
      <section
        aria-label={results ? 'Search results' : `${label} hotlines`}
        className="flex flex-1 flex-col gap-3 rounded-slide bg-card px-3.5 pt-3.25 pb-6 shadow-raised"
      >
        <MobileHotlinesHeader query={query} onQueryChange={setQuery} />
        <MobileHotlineChips active={agency} returnTo={returnTo} />
        {results && (
          <p role="status" className="px-1 text-mobile-ticket-detail text-muted">
            {results.length === 0
              ? `No hotlines match “${shownQuery}”.`
              : `${results.length} result${results.length === 1 ? '' : 's'} for “${shownQuery}”`}
          </p>
        )}
        <ul className="flex flex-col gap-3">
          {cards.map(({ hotline, agencyLabel }) => (
            <li key={hotline.id}>
              <MobileHotlineCard hotline={hotline} category={agencyLabel} />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
