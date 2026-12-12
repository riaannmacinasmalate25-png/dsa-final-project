import { useEffect, useRef, useState, type RefObject } from 'react';
import calendarIcon from '../../../../assets/admin/queue/calendar-range.svg';
import checkGreenIcon from '../../../../assets/admin/queue/check-green.svg';
import chevronIcon from '../../../../assets/admin/queue/chevron-down.svg';
import docsIcon from '../../../../assets/admin/queue/docs.svg';
import viewChevronIcon from '../../../../assets/admin/queue/view-chevron.svg';
import searchIcon from '../../../../assets/hotlines/search.png';
import type { ClaimStatus, HouseholdRequest } from '../../../../data/admin/queue';
import { BatchHistoryMenu } from '../../../../features/admin/queue/components/BatchHistoryMenu';
import type { BatchSummaryDto } from '../../../../services/adminQueue';
import { DateRangeCalendar, type DateRange } from '../../../../features/admin/queue/components/DateRangeCalendar';
import { clockLabel, dateParts, matchesRequest, rangeLabel, type RequestTab } from '../../../../features/admin/queue/requestFilters';
import { PRIORITY_TAG } from './priorityTag';

const TABS: { id: RequestTab; label: string }[] = [
  { id: 'all', label: 'All Requests' },
  { id: 'unclaimed', label: 'Unclaimed' },
  { id: 'claimed', label: 'Claimed' },
];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "Dec 9, 2026, 08:15AM" from 2026-12-09T08:15. */
function submittedLabel(at: string) {
  const [date, time] = at.split('T');
  const { y, m, d } = dateParts(date);
  return `${MONTHS[m]} ${d}, ${y}, ${clockLabel(time)}`;
}

/** "Dec 10, 2026, 9-10AM" from "December 10, 2026" and "9 - 10AM". */
function distributionLabel(request: HouseholdRequest) {
  return `${request.distributionDate.replace(/^(\w{3})\w*/, '$1')}, ${request.distributionSlot.replace(/\s/g, '')}`;
}

/** Closes a popover on a tap outside `ref` or on Escape. */
function useDismiss(open: boolean, ref: RefObject<HTMLElement | null>, onDismiss: () => void) {
  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) onDismiss();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onDismiss();
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, ref, onDismiss]);
}

interface RequestCardProps {
  request: HouseholdRequest;
  menuOpen: boolean;
  onToggleMenu: () => void;
  onOpenDetails: () => void;
  onMarkClaimed: () => void;
}

/** One household request (Figma Component 81 card) with View Details and its menu (Figma 1925:21981). */
function RequestCard({ request, menuOpen, onToggleMenu, onOpenDetails, onMarkClaimed }: RequestCardProps) {
  const tag = PRIORITY_TAG[request.priority];
  const claimed = request.status === 'claimed';
  const ref = useRef<HTMLElement>(null);
  useDismiss(menuOpen, ref, onToggleMenu);

  return (
    <article ref={ref} className="relative rounded-[11px] border border-[#9c9595] bg-white px-2 pt-2.5 pb-2">
      <div className="flex items-center gap-2">
        <h3 className="min-w-0 flex-1 truncate text-black m-type-row-title font-bold">
          {request.queueNo} | {request.referenceNo}
        </h3>
        <span className={`flex h-5.5 w-18.25 shrink-0 items-center justify-center rounded-lg font-display text-mobile-footnote font-bold ${tag.className}`}>
          {tag.label}
        </span>
        <span
          className={`flex h-5.5 w-12.5 shrink-0 items-center justify-center rounded-[10px] font-display text-mobile-footnote ${
            claimed ? 'bg-aq-low-card text-aq-low-title' : 'bg-aq-unclaimed text-black'
          }`}
        >
          {claimed ? 'Claimed' : 'Unclaimed'}
        </span>
      </div>
      <p className="mt-1 font-display text-inv-sm font-bold text-black">{request.representative}</p>
      <p className="mt-1.5 text-mobile-footnote leading-tight text-black">
        Submission: {submittedLabel(request.submittedAt)} | Distribution: {distributionLabel(request)}
      </p>
      <button
        type="button"
        onClick={onToggleMenu}
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        className={`m-btn-compact mt-2 w-full cursor-pointer border bg-white text-aq-view ${ menuOpen ? 'border-aq-view' : 'border-[#becee2]' }`}
      >
        View Details
        <img src={viewChevronIcon} alt="" className={`size-4 transition ${menuOpen ? 'rotate-180' : ''}`} />
      </button>

      {menuOpen && (
        <div
          role="menu"
          aria-label={`Actions for ${request.queueNo}`}
          className="absolute inset-x-0 top-full z-20 mt-1 flex flex-col overflow-hidden rounded-md border border-black/20 bg-white text-inv-name text-black shadow-raised"
        >
          <button
            type="button"
            role="menuitem"
            onClick={onOpenDetails}
            className="flex h-14 cursor-pointer items-center gap-4 pl-17 hover:bg-aq-menu-hover"
          >
            <img src={docsIcon} alt="" className="size-5" />
            Household Details
          </button>
          <button
            type="button"
            role="menuitem"
            disabled={claimed}
            onClick={onMarkClaimed}
            className="flex h-14 items-center gap-4.5 pl-17 enabled:cursor-pointer enabled:hover:bg-aq-menu-hover disabled:text-black/40"
          >
            <img src={checkGreenIcon} alt="" className="size-6" />
            {claimed ? 'Claimed' : 'Mark as Claimed'}
          </button>
        </div>
      )}
    </article>
  );
}

interface MobileRequestHistoryProps {
  /** Every request from the backend (the live list, or one batch's history). */
  requests: readonly HouseholdRequest[];
  /** Claim status, including rows marked as claimed on this page. */
  statusOf: (request: HouseholdRequest) => ClaimStatus;
  onMarkClaimed: (id: number) => void;
  onOpenDetails: (id: number) => void;
  /** Shown when there are no rows yet (loading or offline). */
  emptyMessage?: string;
  /** Release history menu (filter icon), same as desktop. */
  batches: readonly BatchSummaryDto[];
  viewBatch: number | null;
  onViewBatch: (batch: number | null) => void;
}

/**
 * "Household Request History" (Figma 1789:16359, lower half): search, the date range calendar (1925:21772),
 * the filter icon and the claim-status tabs, then one card per request. Same filtering as the desktop table.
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
  const counts: Record<RequestTab, number> = {
    all: requests.length,
    unclaimed: requests.length - claimedCount,
    claimed: claimedCount,
  };

  const rows = requests.map((request) => ({ ...request, status: statusOf(request) })).filter((request) =>
    matchesRequest(request, tab, query, range),
  );

  const choose = (action: (id: number) => void, id: number) => {
    setMenuId(null);
    action(id);
  };

  return (
    <section aria-labelledby="mobile-request-history" className="flex flex-col">
      <h2 id="mobile-request-history" className="pl-1.25 text-black m-type-card-title">
        Household Request History
      </h2>

      <div className="mt-2.5 flex items-center gap-2.5">
        <label className="flex h-9.25 min-w-0 flex-1 items-center gap-3 rounded-[5px] bg-[#f7f9fb] px-3.75 shadow-raised">
          <img src={searchIcon} alt="" className="size-4" />
          <span className="sr-only">Search by reference no. or name</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Reference No. or Name"
            className="min-w-0 flex-1 bg-transparent text-sm text-black outline-none placeholder:text-[#606266]"
          />
        </label>

        <div ref={rangeRef} className="relative">
          <button
            type="button"
            onClick={() => setCalendarOpen((open) => !open)}
            aria-label={`Date range: ${rangeLabel(range)}`}
            aria-expanded={calendarOpen}
            aria-haspopup="dialog"
            className={`m-btn-compact cursor-pointer bg-white shadow-raised ${ calendarOpen || range.start ? 'ring-2 ring-aq-tab-active' : '' }`}
          >
            <img src={calendarIcon} alt="" className="size-5.5" />
            <img src={chevronIcon} alt="" className={`size-4 transition ${calendarOpen ? 'rotate-180' : ''}`} />
          </button>
          {calendarOpen && (
            <div className="absolute top-11 right-0 z-30">
              <DateRangeCalendar range={range} onChange={setRange} initialMonth={range.start ?? `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-01`} />
            </div>
          )}
        </div>

        <BatchHistoryMenu batches={batches} selected={viewBatch} onSelect={onViewBatch} />
      </div>

      {range.start && (
        <p className="mt-2 pl-1 text-xs text-aq-section">
          Showing {rangeLabel(range)}{' '}
          <button type="button" onClick={() => setRange({ start: null, end: null })} className="cursor-pointer font-bold text-aq-calendar-link">
            Clear
          </button>
        </p>
      )}

      <div role="tablist" aria-label="Claim status" className="mt-3.5 grid grid-cols-3 gap-1.5">
        {TABS.map((item) => {
          const active = item.id === tab;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className={`m-chip cursor-pointer border border-black transition ${ active ? 'bg-[#2f9bff] text-white' : 'bg-white text-black hover:bg-aq-tab' }`}
            >
              {item.label} ({counts[item.id].toLocaleString('en-US')})
            </button>
          );
        })}
      </div>

      <div className="mt-3.5 flex flex-col gap-4 px-1">
        {rows.map((request) => (
          <RequestCard
            key={request.id}
            request={request}
            menuOpen={menuId === request.id}
            onToggleMenu={() => setMenuId((open) => (open === request.id ? null : request.id))}
            onOpenDetails={() => choose(onOpenDetails, request.id)}
            onMarkClaimed={() => choose(onMarkClaimed, request.id)}
          />
        ))}
        {rows.length === 0 && (
          <p className="py-6 text-center text-sm text-placeholder">
            {emptyMessage ?? (requests.length === 0 ? 'No requests yet.' : 'No requests match.')}
          </p>
        )}
      </div>
    </section>
  );
}
