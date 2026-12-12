import { useState } from 'react';
import { PUROK_CLAIMS, type Dispatch, type EvacuationCenterRelief, type PurokClaim } from '../../../data/mayor/dashboard';
import { buildXlsx, downloadBlob } from '../../../lib/xlsx';
import { formatNumber, servedFill } from '../format';
import { MayorModal } from './MayorModal';
import { Note, PillButton, ProgressBar, StatTile, StatusPill } from './ui';

/* ------------------------------------------------------------------ Claimed / not claimed list */

type ClaimFilter = 'all' | 'claimed' | 'unclaimed';

const CLAIM_COLS = 'grid grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))] items-center gap-3';

/** Rows per page in the claim list. */
const CLAIM_PAGE_SIZE = 5;

const FILTER_FILE: Record<ClaimFilter, string> = { all: 'all', claimed: 'claimed', unclaimed: 'not-claimed' };

/** Households on the purok's relief list and whether each has claimed (sample data for now). */
function ClaimsTable({ purok, rows }: { purok: string; rows: readonly PurokClaim[] }) {
  const [filter, setFilter] = useState<ClaimFilter>('all');
  const [page, setPage] = useState(0);
  const claimed = rows.filter((row) => row.claimed).length;
  const tabs: readonly { key: ClaimFilter; label: string }[] = [
    { key: 'all', label: `All (${rows.length})` },
    { key: 'claimed', label: `Claimed (${claimed})` },
    { key: 'unclaimed', label: `Not claimed (${rows.length - claimed})` },
  ];
  const filtered = rows.filter((row) => (filter === 'all' ? true : filter === 'claimed' ? row.claimed : !row.claimed));
  const pages = Math.max(1, Math.ceil(filtered.length / CLAIM_PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const visible = filtered.slice(current * CLAIM_PAGE_SIZE, (current + 1) * CLAIM_PAGE_SIZE);
  const first = filtered.length === 0 ? 0 : current * CLAIM_PAGE_SIZE + 1;
  const last = current * CLAIM_PAGE_SIZE + visible.length;

  /** Every household in the current tab, not just this page. */
  const downloadExcel = () => {
    const sheet = [
      ['Name', 'Reference', 'Household size', 'Status'],
      ...filtered.map((row) => [row.name, row.reference, row.householdSize, row.claimed ? 'Claimed' : 'Not claimed']),
    ];
    const slug = purok.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    downloadBlob(buildXlsx(purok, sheet, [28, 14, 16, 14]), `${slug}-relief-${FILTER_FILE[filter]}.xlsx`);
  };

  return (
    <section aria-label="Households that claimed relief" className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-heading text-body font-bold text-mayor-title">Claimed / not claimed</h3>
        <div role="group" aria-label="Filter households" className="flex gap-1.5">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              aria-pressed={filter === tab.key}
              onClick={() => {
                setFilter(tab.key);
                setPage(0);
              }}
              className={`cursor-pointer rounded-tab px-3 py-1 font-heading text-caption font-semibold whitespace-nowrap transition-colors ${
                filter === tab.key ? 'bg-primary text-white' : 'bg-mayor-tile text-navy hover:bg-mayor-close'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>
      <div role="table" aria-label="Households" className="overflow-hidden rounded-card border border-surface">
        <div role="row" className={`${CLAIM_COLS} bg-mayor-tile px-4 py-2 font-heading text-caption font-semibold text-mayor-title`}>
          <span role="columnheader">NAME</span>
          <span role="columnheader" className="text-center">REFERENCE</span>
          <span role="columnheader" className="text-center">HOUSEHOLD</span>
          <span role="columnheader" className="text-center">STATUS</span>
        </div>
        <div>
          {visible.length === 0 ? (
            <p className="px-4 py-3 type-body text-muted">No households in this list.</p>
          ) : (
            visible.map((row) => (
              <div key={row.reference} role="row" className={`${CLAIM_COLS} border-t border-surface px-4 py-2.5 font-heading`}>
                <span role="cell" className="truncate text-subtitle font-semibold text-navy">{row.name}</span>
                <span role="cell" className="text-center text-caption font-medium text-muted tabular-nums">{row.reference}</span>
                <span role="cell" className="text-center text-caption font-medium text-muted tabular-nums">
                  {row.householdSize} {row.householdSize === 1 ? 'person' : 'people'}
                </span>
                <span role="cell" className="flex justify-center">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-caption font-semibold whitespace-nowrap ${
                      row.claimed ? 'bg-success/15 text-success' : 'bg-danger/15 text-danger'
                    }`}
                  >
                    {row.claimed ? 'Claimed' : 'Not claimed'}
                  </span>
                </span>
              </div>
            ))
          )}
        </div>
      </div>
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={downloadExcel}
          disabled={filtered.length === 0}
          className="flex cursor-pointer items-center gap-1.5 rounded-tab bg-success px-3.5 py-1.5 font-heading text-caption font-semibold text-white transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span aria-hidden>⤓</span> Download as Excel
        </button>
        <div className="flex items-center gap-3">
          <span className="font-heading text-caption font-medium text-muted tabular-nums" aria-live="polite">
            {first}–{last} of {filtered.length} · Page {current + 1} of {pages}
          </span>
          <button
            type="button"
            onClick={() => setPage(current - 1)}
            disabled={current === 0}
            className="cursor-pointer rounded-tab bg-mayor-tile px-3.5 py-1.5 font-heading text-caption font-semibold text-navy transition-colors hover:bg-mayor-close disabled:cursor-not-allowed disabled:opacity-40"
          >
            ‹ Back
          </button>
          <button
            type="button"
            onClick={() => setPage(current + 1)}
            disabled={current >= pages - 1}
            className="cursor-pointer rounded-tab bg-primary px-3.5 py-1.5 font-heading text-caption font-semibold text-white transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Next ›
          </button>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ Evacuation center (297:3471) */

export function EvacuationCenterModal({
  center,
  inTransit,
  onClose,
}: {
  center: EvacuationCenterRelief;
  inTransit: readonly Dispatch[];
  onClose: () => void;
}) {
  const percent = center.registered > 0 ? Math.round((center.served / center.registered) * 100) : 0;
  const waiting = center.registered - center.served;
  return (
    <MayorModal
      title={center.barangay}
      subtitle={`${center.site} · ${formatNumber(center.registered)} registered evacuees`}
      width="xl"
      onClose={onClose}
      footer={<PillButton onClick={onClose}>Close</PillButton>}
    >
      <p className="flex items-baseline gap-2">
        <span className="font-heading text-[44px] leading-none font-bold text-navy tabular-nums">{formatNumber(center.served)}</span>
        <span className="font-heading text-body font-semibold text-muted">
          of {formatNumber(center.registered)} received relief goods ({percent}%)
        </span>
      </p>
      <ProgressBar percent={percent} fill={servedFill(center.served, center.registered)} height="h-3" label="Evacuees served" />
      {/* One column: the counts in a row, the supplies side by side, then the note. */}
      <div className="grid grid-cols-4 gap-2.5">
        <StatTile label="Families" value={formatNumber(center.families)} />
        <StatTile label="Seniors" value={formatNumber(center.seniors)} />
        <StatTile label="PWD" value={formatNumber(center.pwd)} />
        <StatTile label="Pregnant" value={formatNumber(center.pregnant)} />
      </div>
      <div className="flex flex-col gap-3">
        <h3 className="font-heading text-body font-bold text-mayor-title">Supplies received</h3>
        {center.received.length === 0 && inTransit.length === 0 ? (
          <p className="type-body text-muted">No supplies have been sent here yet.</p>
        ) : (
          <ul className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-2.5">
            {center.received.map((supply) => (
              <li key={`${supply.item}-${supply.amount}`} className="flex items-center gap-2.5 rounded-card bg-mayor-tile px-3.5 py-2.5">
                <span className="flex min-w-0 flex-1 flex-col gap-0.5 font-heading">
                  <span className="truncate text-subtitle font-bold text-navy">{supply.item}</span>
                  <span className="text-caption font-medium text-muted">{supply.amount}</span>
                </span>
                <StatusPill tone="delivered" />
              </li>
            ))}
            {inTransit.map((dispatch) => (
              <li key={dispatch.code} className="flex items-center gap-2.5 rounded-card bg-mayor-tile px-3.5 py-2.5">
                <span className="flex min-w-0 flex-1 flex-col gap-0.5 font-heading">
                  <span className="truncate text-subtitle font-bold text-navy">{dispatch.item}</span>
                  <span className="text-caption font-medium text-muted">
                    {formatNumber(dispatch.quantity)} {dispatch.unit}
                  </span>
                </span>
                <StatusPill tone={dispatch.stage} />
              </li>
            ))}
          </ul>
        )}
      </div>
      {waiting > 0 && (
        <Note>
          {formatNumber(waiting)} evacuees have not received relief yet. Next distribution: {center.nextDistribution}.
        </Note>
      )}
      <ClaimsTable purok={center.barangay} rows={PUROK_CLAIMS[center.id] ?? []} />
    </MayorModal>
  );
}
