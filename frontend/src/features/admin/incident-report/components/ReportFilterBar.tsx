import searchIcon from '../../../../assets/admin/incident-report/search.svg';
import { searchText } from '../../../../lib/fieldRules';
import {
  DATE_FILTERS,
  PRIORITY_FILTERS,
  STATUS_FILTERS,
  type DateFilter,
  type PriorityFilter,
  type StatusFilter,
} from '../../../../data/admin/incidentReports';
import { FilterSelect } from './FilterSelect';

export interface ReportFilters {
  search: string;
  status: StatusFilter;
  priority: PriorityFilter;
  date: DateFilter;
}

interface ReportFilterBarProps {
  filters: ReportFilters;
  onChange: (filters: ReportFilters) => void;
}

/** Search box and Status / Priority / Date dropdowns above the admin ticket list (Figma 2263:14302). */
export function ReportFilterBar({ filters, onChange }: ReportFilterBarProps) {
  const set = <K extends keyof ReportFilters>(key: K, value: ReportFilters[K]) => onChange({ ...filters, [key]: value });

  return (
    <div className="mt-3 flex h-26 items-center gap-2 rounded-search bg-card px-5.75 shadow-raised">
      <label className="flex h-14.75 min-w-97 flex-1 items-center gap-2 rounded-search border border-filter-border pl-3 focus-within:border-primary">
        <img src={searchIcon} alt="" className="size-6 shrink-0" />
        <input
          type="search"
          value={filters.search}
          onChange={(event) => set('search', searchText.format(event.target.value))}
          placeholder="Search Ticket ID or Purok"
          aria-label="Search Ticket ID or Purok"
          className="h-full min-w-0 flex-1 bg-transparent pr-2 text-subtitle text-ink-soft outline-none placeholder:text-input-placeholder"
        />
      </label>
      <FilterSelect label="Status" options={STATUS_FILTERS} value={filters.status} onChange={(value) => set('status', value)} />
      <FilterSelect label="Priority" options={PRIORITY_FILTERS} value={filters.priority} onChange={(value) => set('priority', value)} />
      <FilterSelect label="Date & time" options={DATE_FILTERS} value={filters.date} onChange={(value) => set('date', value)} alignEnd />
    </div>
  );
}
