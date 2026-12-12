import { useEffect, useState } from 'react';
import { priorityPillClass } from '../../../../features/queue/priorityStyle';
import { formatDate as formatMdy } from '../../../../lib/dates';
import { searchByName, type NameSearchResult } from '../../../../services/reliefRequests';
import { MobileBottomSheet } from './MobileBottomSheet';

interface MobileNameSearchSheetProps {
  name: string;
  onClose: () => void;
}

type SearchState = { kind: 'loading' } | { kind: 'done'; results: NameSearchResult[] } | { kind: 'error' };

const PRIORITY_LABEL: Record<string, string> = { HIGH: 'High', MEDIUM: 'Medium', LOW: 'Neutral' };

const formatDate = (iso: string | null) => {
  if (!iso) return 'To be announced';
  return formatMdy(iso);
};

const formatTime = (time: string) => {
  const [h, m] = time.split(':').map(Number);
  return new Date(2000, 0, 1, h, m).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
};

/** Name search results as a bottom sheet: priority, place in line, schedule and site for each match. */
export function MobileNameSearchSheet({ name, onClose }: MobileNameSearchSheetProps) {
  const [state, setState] = useState<SearchState>({ kind: 'loading' });

  useEffect(() => {
    const controller = new AbortController();
    setState({ kind: 'loading' });
    searchByName(name, controller.signal)
      .then((results) => setState({ kind: 'done', results }))
      .catch(() => {
        if (!controller.signal.aborted) setState({ kind: 'error' });
      });
    return () => controller.abort();
  }, [name]);

  return (
    <MobileBottomSheet labelledBy="mobile-search-title" onClose={onClose}>
      {(close) => (
        <div className="flex min-h-0 flex-col overflow-y-auto px-5 pt-9 pb-5 font-display">
          <p className="text-xs text-popup-muted">Search results for</p>
          <h2 id="mobile-search-title" className="break-words text-black m-type-page-title">
            “{name}”
          </h2>

          <div className="mt-4 min-h-24">
            {state.kind === 'loading' && <p className="text-sm text-popup-muted">Searching…</p>}
            {state.kind === 'error' && <p className="text-sm text-black">Couldn&apos;t reach the server. Please try again.</p>}
            {state.kind === 'done' && state.results.length === 0 && (
              <p className="text-sm text-black">
                No one named <b>{name}</b> is on the list. Check the spelling, or try just the first or last name.
              </p>
            )}
            {state.kind === 'done' && state.results.length > 0 && (
              <ul className="flex flex-col gap-3">
                {state.results.map((result, index) => {
                  const claimed = result.claimStatus?.toUpperCase() === 'CLAIMED';
                  const priority = result.priorityLevel?.toUpperCase() ?? 'LOW';
                  return (
                    <li key={`${result.name}-${index}`} className="rounded-xl bg-donated-panel px-4 py-3.5 text-sm text-black">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="mr-auto text-base font-bold">{result.name}</span>
                        <span className={`rounded-[11px] px-3 py-0.5 text-xs ${priorityPillClass(priority)}`}>
                          {PRIORITY_LABEL[priority] ?? 'Neutral'}
                        </span>
                        <span
                          className={`rounded-[11px] px-3 py-0.5 text-xs font-bold ${
                            claimed ? 'bg-success text-white' : 'border border-black bg-white text-black'
                          }`}
                        >
                          {claimed ? 'Claimed' : 'Waiting'}
                        </span>
                      </div>
                      <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
                        <dt className="font-bold">Queue No.</dt>
                        <dd>{result.queueNumber ?? (claimed ? 'Already claimed' : '—')}</dd>
                        <dt className="font-bold">Schedule</dt>
                        <dd>
                          {formatDate(result.distributionDate)}
                          {result.distributionDate && result.scheduleTime ? `, ${formatTime(result.scheduleTime)}` : ''}
                        </dd>
                        <dt className="font-bold">Site</dt>
                        <dd>{result.site?.trim() || 'To be announced'}</dd>
                      </dl>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <button
            type="button"
            onClick={close}
            className="m-btn mt-5 shrink-0 cursor-pointer bg-primary text-white transition hover:bg-navy"
          >
            Close
          </button>
        </div>
      )}
    </MobileBottomSheet>
  );
}
