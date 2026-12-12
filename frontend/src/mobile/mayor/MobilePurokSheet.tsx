import { useState } from 'react';
import closeIcon from '../../assets/close.svg';
import { PUROK_CLAIMS, type Dispatch, type EvacuationCenterRelief, type PurokClaim } from '../../data/mayor/dashboard';
import { downloadClaimsExcel, type ClaimFilter } from '../../features/mayor/claimsExcel';
import { Note, ProgressBar, StatusPill } from '../../features/mayor/components/ui';
import { formatNumber, servedFill } from '../../features/mayor/format';
import { MobileFilterChips } from '../admin/shared';
import { MobileBottomSheet } from '../features/queue/components/MobileBottomSheet';

const TITLE_ID = 'mobile-purok-sheet-title';

/** Households per page, as on desktop. */
const PAGE_SIZE = 5;

/** Claimed / not claimed list: the desktop table as one row card per household, with the same tabs, paging and Excel download. */
function ClaimsList({ purok, rows }: { purok: string; rows: readonly PurokClaim[] }) {
  const [filter, setFilter] = useState<ClaimFilter>('all');
  const [page, setPage] = useState(0);
  const claimed = rows.filter((row) => row.claimed).length;
  const filtered = rows.filter((row) => (filter === 'all' ? true : filter === 'claimed' ? row.claimed : !row.claimed));
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const visible = filtered.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE);
  const first = filtered.length === 0 ? 0 : current * PAGE_SIZE + 1;
  const last = current * PAGE_SIZE + visible.length;

  return (
    <section aria-label="Households that claimed relief" className="flex flex-col gap-2.5">
      <h3 className="text-mayor-title m-type-card-title">Claimed / not claimed</h3>
      <MobileFilterChips
        label="Filter households"
        value={filter}
        onChange={(next) => {
          setFilter(next);
          setPage(0);
        }}
        options={[
          { value: 'all', label: 'All', count: rows.length },
          { value: 'claimed', label: 'Claimed', count: claimed },
          { value: 'unclaimed', label: 'Not claimed', count: rows.length - claimed },
        ]}
      />
      {visible.length === 0 ? (
        <p className="py-2 text-muted m-type-body">No households in this list.</p>
      ) : (
        <ul aria-label="Households" className="flex flex-col divide-y divide-surface overflow-hidden rounded-card border border-surface">
          {visible.map((row) => (
            <li key={row.reference} className="flex items-center gap-2 bg-white px-3 py-2.5">
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-navy m-type-row-title font-semibold">{row.name}</span>
                <span className="text-muted m-type-caption tabular-nums">
                  {row.reference} · {row.householdSize} {row.householdSize === 1 ? 'person' : 'people'}
                </span>
              </div>
              <span
                className={`shrink-0 rounded-full px-2.5 py-0.5 m-type-pill whitespace-nowrap ${
                  row.claimed ? 'bg-success/15 text-success' : 'bg-danger/15 text-danger'
                }`}
              >
                {row.claimed ? 'Claimed' : 'Not claimed'}
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className="text-center font-medium text-muted m-type-caption tabular-nums" aria-live="polite">
        {first}–{last} of {filtered.length} · Page {current + 1} of {pages}
      </p>
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => setPage(current - 1)}
          disabled={current === 0}
          className="m-btn cursor-pointer bg-mayor-tile text-navy disabled:cursor-not-allowed disabled:opacity-40"
        >
          ‹ Back
        </button>
        <button
          type="button"
          onClick={() => setPage(current + 1)}
          disabled={current >= pages - 1}
          className="m-btn cursor-pointer bg-primary text-white disabled:cursor-not-allowed disabled:opacity-40"
        >
          Next ›
        </button>
      </div>
      <button
        type="button"
        onClick={() => downloadClaimsExcel(purok, filtered, filter)}
        disabled={filtered.length === 0}
        className="m-btn w-full cursor-pointer bg-success text-white disabled:cursor-not-allowed disabled:opacity-50"
      >
        <span aria-hidden>⤓</span> Download as Excel
      </button>
    </section>
  );
}

interface MobilePurokSheetProps {
  center: EvacuationCenterRelief;
  inTransit: readonly Dispatch[];
  onClose: () => void;
}

/** The desktop purok pop-up as a bottom sheet: served figure, group counts, supplies, note and the claims list. */
export function MobilePurokSheet({ center, inTransit, onClose }: MobilePurokSheetProps) {
  const percent = center.registered > 0 ? Math.round((center.served / center.registered) * 100) : 0;
  const waiting = center.registered - center.served;
  const counts = [
    { label: 'Families', value: center.families },
    { label: 'Seniors', value: center.seniors },
    { label: 'PWD', value: center.pwd },
    { label: 'Pregnant', value: center.pregnant },
  ];

  return (
    <MobileBottomSheet labelledBy={TITLE_ID} onClose={onClose} className="h-[calc(100dvh-24px)]">
      {(close) => (
        <div className="flex min-h-0 flex-1 flex-col">
          <header className="flex shrink-0 items-start gap-3 border-b border-black/10 px-4 pt-8 pb-3">
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <h2 id={TITLE_ID} className="text-navy m-type-page-title">
                {center.barangay}
              </h2>
              <p className="text-muted m-type-subtitle">
                {center.site} · {formatNumber(center.registered)} registered evacuees
              </p>
            </div>
            <button type="button" onClick={close} aria-label="Close" className="m-btn-icon shrink-0 cursor-pointer bg-mayor-close">
              <img src={closeIcon} alt="" className="size-3.5" />
            </button>
          </header>

          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pt-4 pb-6">
            <div className="flex flex-col gap-2">
              <p className="flex flex-wrap items-baseline gap-x-2">
                <span className="font-heading text-[36px] leading-none font-bold text-navy tabular-nums">{formatNumber(center.served)}</span>
                <span className="font-semibold text-muted m-type-label">
                  of {formatNumber(center.registered)} received relief goods ({percent}%)
                </span>
              </p>
              <ProgressBar percent={percent} fill={servedFill(center.served, center.registered)} height="h-3" label="Evacuees served" />
            </div>

            <dl className="grid grid-cols-2 gap-2">
              {counts.map((count) => (
                <div key={count.label} className="flex flex-col gap-0.5 rounded-card bg-mayor-tile px-3 py-2.5">
                  <dt className="font-semibold text-muted m-type-caption">{count.label}</dt>
                  <dd className="text-navy m-type-card-title tabular-nums">{formatNumber(count.value)}</dd>
                </div>
              ))}
            </dl>

            <section className="flex flex-col gap-2.5" aria-label="Supplies received">
              <h3 className="text-mayor-title m-type-card-title">Supplies received</h3>
              {center.received.length === 0 && inTransit.length === 0 ? (
                <p className="text-muted m-type-body">No supplies have been sent here yet.</p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {center.received.map((supply) => (
                    <li key={`${supply.item}-${supply.amount}`} className="flex items-center gap-2.5 rounded-card bg-mayor-tile px-3 py-2.5">
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate text-navy m-type-row-title font-bold">{supply.item}</span>
                        <span className="text-muted m-type-caption">{supply.amount}</span>
                      </span>
                      <StatusPill tone="delivered" />
                    </li>
                  ))}
                  {inTransit.map((dispatch) => (
                    <li key={dispatch.code} className="flex items-center gap-2.5 rounded-card bg-mayor-tile px-3 py-2.5">
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate text-navy m-type-row-title font-bold">{dispatch.item}</span>
                        <span className="text-muted m-type-caption">
                          {formatNumber(dispatch.quantity)} {dispatch.unit}
                        </span>
                      </span>
                      <StatusPill tone={dispatch.stage} />
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {waiting > 0 && (
              <Note>
                {formatNumber(waiting)} evacuees have not received relief yet. Next distribution: {center.nextDistribution}.
              </Note>
            )}

            <ClaimsList purok={center.barangay} rows={PUROK_CLAIMS[center.id] ?? []} />

            <button type="button" onClick={close} className="m-btn w-full cursor-pointer bg-navy text-white">
              Close
            </button>
          </div>
        </div>
      )}
    </MobileBottomSheet>
  );
}
