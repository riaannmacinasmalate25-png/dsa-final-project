import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { formatDateTime } from '../../../../lib/dates';
import searchIcon from '../../../../assets/records/search.svg';
import { ReportSelect } from '../../../../features/incident-report/components/ReportSelect';
import { useSession } from '../../../../features/auth/session';
import { listIncidents, subscribeToIncidentChanges } from '../../../../services/api';
import type { IncidentResponseDto } from '../../../../features/incident-report/types';
import type { IncidentTicket, TicketPriority, TicketStatus } from '../../../../types/dashboard';
import { MobilePublicTicketCard } from './MobilePublicTicketCard';

/** Status dropdown (Figma 2638:11952), same values as desktop. "Hold / Escalated" lists VERIFIED tickets. */
const STATUS_OPTIONS = [
  { value: 'ALL', label: 'All Statuses' },
  { value: 'PENDING', label: 'Pending Review' },
  { value: 'DISPATCHED', label: 'Dispatched' },
  { value: 'IN_PROGRESS', label: 'On-Going' },
  { value: 'RESOLVED', label: 'Resolved' },
  { value: 'REJECTED', label: 'Rejected / Invalid' },
  { value: 'VERIFIED', label: 'Hold / Escalated' },
];

const CONTROL =
  'h-mobile-search w-full rounded-search border border-ticket-control-border bg-ticket-control text-mobile-input text-navy outline-none focus-within:border-primary';

function formatCategoryLabel(category: string): string {
  const lower = category.toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

function formatReportedTime(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return formatDateTime(parsed);
}

function mapDtoToTicket(dto: IncidentResponseDto): IncidentTicket {
  return {
    id: dto.referenceNumber,
    priority: (dto.priority?.toLowerCase() || 'medium') as TicketPriority,
    category: dto.subCategory
      ? `${formatCategoryLabel(dto.category || 'OTHER')} • ${dto.subCategory}`
      : formatCategoryLabel(dto.category || 'OTHER'),
    location:
      [dto.purok, dto.streetLandmark].filter(Boolean).join(', ') ||
      dto.locationText ||
      `GPS (${dto.latitude.toFixed(4)}, ${dto.longitude.toFixed(4)})`,
    status: (dto.status?.toLowerCase() || 'pending') as TicketStatus,
    summary: dto.description,
    responseUnit: dto.assignedResponseUnit || 'Pending Assignment',
    authoritiesNotified:
      dto.authoritiesNotifiedDetail || (dto.authoritiesNotified ? 'Yes (Police / 911 / BFP)' : 'No (Handled by Barangay Desk)'),
    dispatchUpdate: dto.dispatchUpdate || dto.slaTarget || 'Awaiting dispatch',
    reportedAt: formatReportedTime(dto.reportedAt),
    reportedBy: dto.reporterName || 'Confidential Reporter',
    responder: dto.assignedOfficerName || undefined,
    weatherSummary: dto.weatherSummary || undefined,
    queueingNumber: dto.queueingNumber,
    slaTarget: dto.slaTarget,
    timeline: dto.timeline,
    evidenceFiles: dto.evidenceFiles,
  };
}

/** Incident Report - Track Status on mobile (Figma 2637:18602). Live-synced with /api/incidents and Home category links. */
export function MobileTrackStatusPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const categoryFilter = searchParams.get('category')?.toUpperCase() || undefined;
  const session = useSession();
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [tickets, setTickets] = useState<IncidentTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadTickets = useCallback(async () => {
    setError(null);
    try {
      const scope =
        statusFilter === 'ALL' || statusFilter === 'ACTIVE' || statusFilter === 'RESOLVED'
          ? statusFilter
          : undefined;
      const status = scope ? undefined : statusFilter;
      const data = await listIncidents({
        scope,
        status,
        category: categoryFilter,
        q: searchQuery.trim() || undefined,
        view: 'public',
      });
      setTickets(data.map(mapDtoToTicket));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load incident tickets.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, categoryFilter, searchQuery]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadTickets();
    }, 250);
    const unsubscribe = subscribeToIncidentChanges(() => {
      void loadTickets();
    });
    return () => {
      window.clearTimeout(timer);
      unsubscribe();
    };
  }, [loadTickets]);

  return (
    <section aria-labelledby="mobile-track-status-title" className="flex flex-col pt-3">
      <h1 id="mobile-track-status-title" className="font-heading text-mobile-step-title font-black text-navy">
        Active &amp; Recent Incident Tickets
      </h1>
      <p className="text-mobile-priority font-light text-ticket-ink">Live dispatch updates from Barangay 1 Action Center</p>
      <label className={`mt-3 flex items-center gap-3 px-6 ${CONTROL}`}>
        <img src={searchIcon} alt="" className="size-5 shrink-0" />
        <input
          type="search"
          aria-label="Search Ticket ID or Purok"
          placeholder="Search Ticket ID or Purok"
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-placeholder"
        />
      </label>
      <div className="mt-2.5 flex items-center justify-between gap-2">
        <ReportSelect
          ariaLabel="Filter reports by status"
          value={statusFilter}
          options={STATUS_OPTIONS}
          placeholder="All Statuses"
          onChange={setStatusFilter}
          className="w-mobile-status-filter"
          controlClass="h-mobile-status-filter-h w-full rounded-search border border-ticket-control-border bg-ticket-control px-6 text-lg text-navy outline-none"
          optionClass="px-5 py-2 text-mobile-field text-black"
        />
        {categoryFilter && (
          <button
            type="button"
            onClick={() => {
              const next = new URLSearchParams(searchParams);
              next.delete('category');
              setSearchParams(next, { replace: true });
            }}
            className="m-btn-compact cursor-pointer border border-primary/40 bg-white text-primary"
          >
            {formatCategoryLabel(categoryFilter)} ×
          </button>
        )}
      </div>
      <div className="mt-4 flex flex-col gap-6">
        {loading && tickets.length === 0 ? (
          <p className="rounded-mobile-report bg-card px-4 py-6 text-center text-sm font-semibold text-placeholder shadow-raised">
            Loading incident tickets...
          </p>
        ) : error ? (
          <p role="alert" className="rounded-mobile-report bg-card px-4 py-6 text-center text-sm font-semibold text-exit shadow-raised">
            {error}
          </p>
        ) : tickets.length === 0 ? (
          <p className="rounded-mobile-report bg-card px-4 py-6 text-center text-sm font-semibold text-placeholder shadow-raised">
            {session ? 'No incident tickets found matching your filter.' : 'Sign in to see the reports you filed.'}
          </p>
        ) : (
          tickets.map((ticket) => <MobilePublicTicketCard key={ticket.id} ticket={ticket} onUpdated={() => void loadTickets()} />)
        )}
      </div>
    </section>
  );
}
