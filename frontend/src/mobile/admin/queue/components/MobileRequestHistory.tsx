import { useRef, useState } from 'react';
import calendarIcon from '../../../../assets/admin/queue/calendar-range.svg';
import chevronIcon from '../../../../assets/admin/queue/chevron-down.svg';
import type { ClaimStatus, HouseholdRequest } from '../../../../data/admin/queue';
import { DateRangeCalendar, type DateRange } from '../../../../features/admin/queue/components/DateRangeCalendar';
import { matchesRequest, rangeLabel, type RequestTab } from '../../../../features/admin/queue/requestFilters';
import type { BatchSummaryDto } from '../../../../services/adminQueue';
import {
  MobileEmptyState,
  MobileFilterChips,
  MobileFilterDropdown,
  MobileSearchBar,
  useDismiss,
  type FilterChipOption,
  type FilterDropdownOption,
} from '../../shared';
import { MobileRequestCard } from './MobileRequestCard';
import { batchName } from './requestLabels';

/** Dropdown value for "All Batches", which is the live queue (viewBatch null). */
const ALL_BATCHES = 'all';

interface MobileRequestHistoryProps {
  /** Every request from the backend (the live list, or one batch's history). */
  requests: readonly HouseholdRequest[];
  /** Claim status, including rows marked as claimed on this page. */
  statusOf: (request: HouseholdRequest) => ClaimStatus;
  onMarkClaimed: (id: number) => void;
  onOpenDetails: (id: number) => void;
  /** Shown when there are no rows yet (loading or offline). */
  emptyMessage?: string;
  /** Release history for the batch dropdown, same data as desktop. */
  batches: readonly BatchSummaryDto[];
  viewBatch: number | null;
  onViewBatch: (batch: number | null) => void;
}

/**
 * "Household Request History" (Figma 2537:13201): search, the All Batches dropdown (2537:12812) and the date range
 * calendar, the All / Unclaimed / Claimed chips with counts, then one card per request (2537:13465).
 * Same filtering as the desktop table.
 */
export function MobileRequestHistory({
  requests,
  statusOf,
  onMarkClaimed,
  onOpenDetails,
  emptyMessage,
  batches,
  viewBatch,
  onViewBatch,
}: MobileRequestHistoryProps) {
  const [tab, setTab] = useState<RequestTab>('all');
  const [query, setQuery] = useState('');
  const [range, setRange] = useState<DateRange>({ start: null, end: null });
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [menuId, setMenuId] = useState<number | null>(null);
  const rangeRef = useRef<HTMLDivElement>(null);
  useDismiss(calendarOpen, rangeRef, () => setCalendarOpen(false));

  const claimedCount = requests.filter((request) => statusOf(request) === 'claimed').length;
  const tabs: FilterChipOption<RequestTab>[] = [
    { value: 'all', label: 'All', count: requests.length },
    { value: 'unclaimed', label: 'Unclaimed', count: requests.length - claimedCount },
    { value: 'claimed', label: 'Claimed', count: claimedCount },
  ];
  const batchOptions: FilterDropdownOption[] = [
    { value: ALL_BATCHES, label: 'All Batches' },
    ...batches.map((batch) => ({ value: String(batch.batchNumber), label: batchName(batch.batchNumber) })),
  ];

  const rows = requests.map((request) => ({ ...request, status: statusOf(request) })).filter((request) =>
    matchesRequest(request, tab, query, range),
  );

  const choose = (action: (id: number) => void, id: number) => {
    setMenuId(null);
    action(id);
  };

  const clearFilters = () => {
    setTab('all');
    setQuery('');
    setRange({ start: null, end: null });
  };

  return (
    <section aria-labelledby="mobile-request-history" className="flex flex-col">
      <h2 id="mobile-request-history" className="pl-1.25 text-black m-type-card-title">
        Household Request History
      </h2>

      <div className="mt-2.5 flex flex-col gap-2.5">
        <MobileSearchBar
          value={query}
          onChange={setQuery}
          placeholder="Reference No. or Name"
          label="Search by reference no. or name"
        />

        <div className="flex items-start gap-2.5">
          <div className="min-w-0 flex-1">
            <MobileFilterDropdown
              label="Batch"
              options={batchOptions}
              value={viewBatch == null ? ALL_BATCHES : String(viewBatch)}
              onChange={(value) => onViewBatch(value === ALL_BATCHES ? null : Number(value))}
            />
          </div>

          <div ref={rangeRef} className="relative">
            <button
              type="button"
              onClick={() => setCalendarOpen((open) => !open)}
              aria-label={`Date range: ${rangeLabel(range)}`}
              aria-expanded={calendarOpen}
              aria-haspopup="dialog"
              className={`m-btn-compact cursor-pointer border border-ink bg-white ${
                calendarOpen || range.start ? 'ring-2 ring-aq-tab-active' : ''
              }`}
            >
              <img src={calendarIcon} alt="" className="size-5.5" />
              <img src={chevronIcon} alt="" className={`size-4 transition ${calendarOpen ? 'rotate-180' : ''}`} />
            </button>
            {calendarOpen && (
              <div className="absolute top-11 right-0 z-30">
                <DateRangeCalendar
                  range={range}
                  onChange={setRange}
                  initialMonth={
                    range.start ?? `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-01`
                  }
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {range.start && (
        <p className="mt-2 pl-1 text-xs text-aq-section">
          Showing {rangeLabel(range)}{' '}
          <button type="button" onClick={() => setRange({ start: null, end: null })} className="cursor-pointer font-bold text-aq-calendar-link">
            Clear
          </button>
        </p>
      )}

      <div className="mt-3.5">
        <MobileFilterChips label="Claim status" options={tabs} value={tab} onChange={setTab} />
      </div>

      <div className="mt-3.5 flex flex-col gap-3">
        {rows.map((request) => (
          <MobileRequestCard
            key={request.id}
            request={request}
            menuOpen={menuId === request.id}
            onToggleMenu={() => setMenuId((open) => (open === request.id ? null : request.id))}
            onOpenDetails={() => choose(onOpenDetails, request.id)}
            onMarkClaimed={() => choose(onMarkClaimed, request.id)}
          />
        ))}
        {rows.length === 0 && (
          <MobileEmptyState
            title={emptyMessage ?? (requests.length === 0 ? 'No requests yet' : 'No requests match')}
            action={requests.length > 0 ? { label: 'Clear filters', onClick: clearFilters } : undefined}
          />
        )}
      </div>
    </section>
  );
}
