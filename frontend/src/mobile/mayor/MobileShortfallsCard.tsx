import { useState } from 'react';
import type { Shortfall } from '../../data/mayor/dashboard';
import { formatNumber } from '../../features/mayor/format';
import { ProgressBar, StatusPill } from '../../features/mayor/components/ui';
import { MobileFilterChips, type FilterChipOption } from '../admin/shared';

/** Same chips as desktop: Medical and Rescue Gear are Equipment; Shelter, Clothing and Hygiene are Others. */
type ChipKey = 'all' | 'food' | 'beverages' | 'medicine' | 'equipment' | 'others';

const chipOf = (group: Shortfall['group']): ChipKey =>
  group === 'shelter' || group === 'clothing' || group === 'hygiene' ? 'others' : group;

const CHIPS: readonly { key: ChipKey; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'food', label: 'Food' },
  { key: 'beverages', label: 'Beverages' },
  { key: 'equipment', label: 'Equipment' },
  { key: 'medicine', label: 'Medicine' },
  { key: 'others', label: 'Others' },
];

/** Cards shown before "Show all"; fewer than desktop's eight, since each row is a card on a phone. */
const PREVIEW_ROWS = 5;

const FILL = { 'no-stock': 'bg-mayor-critical', 'low-stock': 'bg-mayor-warning', 'in-stock': 'bg-mayor-covered' } as const;

function coverageLabel(row: Shortfall): string {
  if (row.coverage >= 100) return `${row.coverage}% · covered`;
  if (row.onHand > 0 && row.coverage < 1) return '<1% of need';
  return `${row.coverage}% of need`;
}

/**
 * "What's lacking in the inventory" on mobile: the desktop table reflowed into one card per item
 * (name, SKU · category and status on top, on hand / needed below, then the coverage bar).
 * Only No Stock and Low Stock items, most critical first, as on desktop.
 */
export function MobileShortfallsCard({ rows, totalEvacuees }: { rows: readonly Shortfall[]; totalEvacuees: number }) {
  const [chip, setChip] = useState<ChipKey>('all');
  const [showAll, setShowAll] = useState(false);
  const lacking = rows.filter((row) => row.level !== 'in-stock');
  const filtered = chip === 'all' ? lacking : lacking.filter((row) => chipOf(row.group) === chip);
  const visible = showAll ? filtered : filtered.slice(0, PREVIEW_ROWS);
  const options: FilterChipOption<ChipKey>[] = CHIPS.map((entry) => ({ value: entry.key, label: entry.label }));

  return (
    <section aria-labelledby="mayor-lacking-title" className="flex flex-col gap-3 rounded-[14px] border border-mobile-tab-border bg-white p-4">
      <header className="flex flex-col gap-0.5">
        <h2 id="mayor-lacking-title" className="text-mayor-title uppercase m-type-section-header">
          What&apos;s lacking in the inventory
        </h2>
        <p className="text-mayor-subtitle m-type-subtitle">
          On hand vs. the 3-day need for {formatNumber(totalEvacuees)} evacuees · most critical first
        </p>
      </header>

      <MobileFilterChips
        label="Filter by category"
        options={options}
        value={chip}
        onChange={(next) => {
          setChip(next);
          setShowAll(false);
        }}
      />

      {visible.length === 0 ? (
        <p className="py-2 text-muted m-type-body">Nothing is lacking in this category.</p>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {visible.map((row) => (
            <li key={row.id ?? row.sku} className="flex flex-col gap-2.5 rounded-card border border-surface bg-white p-3 shadow-raised">
              <div className="flex items-start gap-2">
                <div className="flex min-w-0 flex-1 flex-col">
                  <p className="text-navy m-type-row-title font-bold">{row.name}</p>
                  <p className="truncate text-mayor-meta m-type-caption">
                    {row.sku} · {chipOf(row.group) === 'equipment' ? 'Equipment' : row.groupLabel}
                  </p>
                </div>
                <StatusPill tone={row.level} />
              </div>
              <dl className="grid grid-cols-2 gap-2">
                <div className="flex min-w-0 flex-col">
                  <dt className="text-mayor-meta m-type-caption">On hand</dt>
                  <dd className="truncate text-ink m-type-row-title font-bold tabular-nums">
                    {formatNumber(row.onHand)} <span className="font-normal text-mayor-meta m-type-caption">{row.unit}</span>
                  </dd>
                </div>
                <div className="flex min-w-0 flex-col">
                  <dt className="text-mayor-meta m-type-caption">Needed</dt>
                  <dd className="text-ink m-type-row-title font-bold tabular-nums">{formatNumber(row.needed)}</dd>
                </div>
              </dl>
              <div className="flex items-center gap-2.5">
                <div className="min-w-0 flex-1">
                  <ProgressBar percent={row.coverage} fill={FILL[row.level]} label={`${row.name} coverage`} stub />
                </div>
                <p className="shrink-0 font-semibold text-muted m-type-caption">{coverageLabel(row)}</p>
              </div>
            </li>
          ))}
        </ul>
      )}

      {filtered.length > PREVIEW_ROWS && (
        <button
          type="button"
          onClick={() => setShowAll((value) => !value)}
          className="m-btn w-full cursor-pointer border border-mobile-tab-border bg-white text-primary"
        >
          {showAll ? 'Show fewer' : `Show all ${filtered.length} items`}
        </button>
      )}
    </section>
  );
}
