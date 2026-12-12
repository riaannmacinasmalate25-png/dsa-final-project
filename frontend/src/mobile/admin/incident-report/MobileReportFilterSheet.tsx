import {
  DATE_FILTERS,
  PRIORITY_FILTERS,
  STATUS_FILTERS,
  type ReportFilterOption,
} from '../../../data/admin/incidentReports';
import type { ReportFilters } from '../../../features/admin/incident-report/components/ReportFilterBar';
import { MobileBottomSheet } from '../../features/queue/components/MobileBottomSheet';

interface MobileReportFilterSheetProps {
  filters: ReportFilters;
  onChange: (filters: ReportFilters) => void;
  onClose: () => void;
}

const TITLE_ID = 'mobile-report-filter-title';

function OptionGroup<T extends string>({
  title,
  options,
  value,
  onSelect,
}: {
  title: string;
  options: readonly ReportFilterOption<T>[];
  value: T;
  onSelect: (value: T) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-extrabold tracking-wide text-review-section uppercase">{title}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={selected}
              onClick={() => onSelect(option.value)}
              className={`m-chip cursor-pointer border ${ selected ? 'border-navy bg-navy text-white' : 'border-filter-border bg-white text-ink-soft hover:bg-decision' }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/**
 * Filter sheet for the mobile admin Incident Report. On mobile the desktop Status, Priority and
 * Date & time dropdowns become one Filter button; this sheet holds the same choices.
 */
export function MobileReportFilterSheet({ filters, onChange, onClose }: MobileReportFilterSheetProps) {
  const set = <K extends keyof ReportFilters>(key: K, value: ReportFilters[K]) => onChange({ ...filters, [key]: value });

  return (
    <MobileBottomSheet labelledBy={TITLE_ID} onClose={onClose}>
      {(close) => (
        <div className="flex min-h-0 flex-col">
          <div className="flex flex-col gap-5 overflow-y-auto px-5 pt-9 pb-4">
            <h2 id={TITLE_ID} className="text-navy m-type-card-title">
              Filter reports
            </h2>
            <OptionGroup title="Status" options={STATUS_FILTERS} value={filters.status} onSelect={(value) => set('status', value)} />
            <OptionGroup title="Priority" options={PRIORITY_FILTERS} value={filters.priority} onSelect={(value) => set('priority', value)} />
            <OptionGroup title="Date & time" options={DATE_FILTERS} value={filters.date} onSelect={(value) => set('date', value)} />
          </div>
          <div className="flex gap-2.5 border-t border-black/10 px-5 pt-3.5 pb-5">
            <button
              type="button"
              onClick={() => onChange({ ...filters, status: 'all', priority: 'all', date: 'all' })}
              className="m-btn min-w-0 flex-1 basis-0 cursor-pointer border border-cancel-border bg-white text-review-caption hover:bg-notes"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={close}
              className="m-btn min-w-0 flex-1 basis-0 cursor-pointer bg-finish text-white hover:brightness-125"
            >
              Show results
            </button>
          </div>
        </div>
      )}
    </MobileBottomSheet>
  );
}
