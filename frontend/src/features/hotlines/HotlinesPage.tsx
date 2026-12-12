import { Link, Navigate, useLocation, useParams } from 'react-router';
import { HotlineCard } from '../../components/HotlineCard';
import { HOTLINE_AGENCIES, isHotlineAgency } from '../../data/hotlines';
import { getIncidentReturnTo } from '../incident-report/IncidentReportLayout';
import { hotlinesPath } from '../../routes';
import { HotlinesHeader } from './components/HotlinesHeader';
import { HotlineTabs } from './components/HotlineTabs';
import { SectionHeading } from './components/SectionHeading';
import { useHotlineSearch } from './useHotlineSearch';
import { useHotlines } from './useHotlines';
import { useWithBase } from '../../lib/routeBase';

/**
 * Hotlines (flow screens 18-22). One page for all five tabs; /hotlines/:agency picks the tab and data.
 * Typing in the search box lists matching hotlines from every tab; choosing a tab clears the search.
 */
export function HotlinesPage() {
  const { agency } = useParams();
  const withBase = useWithBase();
  const returnTo = (useLocation().state as { returnTo?: string } | null)?.returnTo ?? getIncidentReturnTo();
  const { query, setQuery, results } = useHotlineSearch(agency);
  const tabHotlines = useHotlines(agency);
  if (!isHotlineAgency(agency)) return <Navigate to={withBase(hotlinesPath('police'))} replace />;

  const label = HOTLINE_AGENCIES.find((item) => item.key === agency)?.label ?? '';
  const hotlines = results ? results.map((match) => match.hotline) : tabHotlines;
  const heading = results ? `Search results (${results.length})` : `${label} Hotlines`;

  return (
    <>
      <HotlinesHeader query={query} onSearch={setQuery} />
      <div className="flex flex-col gap-section page-canvas">
      {returnTo && (
        <div>
          <Link
            to={returnTo}
            className="inline-flex h-control-compact items-center gap-2 rounded-xl bg-primary px-compact-x type-button text-card shadow-raised hover:brightness-110"
          >
            <span aria-hidden="true">←</span> Back to Incident Report
          </Link>
        </div>
      )}
        <div>
          <HotlineTabs active={agency} returnTo={returnTo} />
        </div>
        <div>
          <SectionHeading>{heading}</SectionHeading>
        </div>
        {results && results.length === 0 && (
          <p role="status" className="type-body text-muted">
            No hotlines match “{query.trim()}”.
          </p>
        )}
        <div className="grid grid-cols-2 gap-card-gap">
          {hotlines.map((hotline) => (
            <HotlineCard key={hotline.id} hotline={hotline} />
          ))}
        </div>
      </div>
    </>
  );
}
