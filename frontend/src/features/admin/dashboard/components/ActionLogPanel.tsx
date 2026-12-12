import { useEffect, useState } from 'react';
import { Card } from '../../../../components/Card';
import { formatDateTime } from '../../../../lib/dates';
import { describeApiError } from '../../../../services/api';
import { fetchActionLog, type ActionLogEntry, type ActionLogPage } from '../../../../services/adminAccounts';

const ACTIONS = ['Created', 'Updated', 'Deleted'] as const;
const PREVIEW_COUNT = 3;

const ACTION_STYLE: Record<ActionLogEntry['action'], string> = {
  Created: 'bg-emerald-100 text-emerald-800',
  Updated: 'bg-blue-100 text-blue-800',
  Deleted: 'bg-rose-100 text-rose-800',
};

const field = 'h-control-compact rounded-lg border border-slate-300 bg-white px-3 text-caption';

/**
 * Action Log card on the admin Home: the latest changes by admins and the Mayor. Expanding it opens the
 * filters (admin or text, action, date range) and paging inside the same Card the other panels use.
 */
export function ActionLogPanel() {
  const [expanded, setExpanded] = useState(false);
  const [q, setQ] = useState('');
  const [action, setAction] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(0);
  const [data, setData] = useState<ActionLogPage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let live = true;
    // Typing in the search box waits a moment before asking the server again.
    const timer = setTimeout(() => {
      setLoading(true);
      fetchActionLog(expanded ? { q: q.trim(), action, from, to, page } : { page: 0, size: PREVIEW_COUNT })
        .then((result) => {
          if (!live) return;
          setData(result);
          setError(null);
        })
        .catch((e: unknown) => live && setError(describeApiError(e)))
        .finally(() => live && setLoading(false));
    }, 250);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [expanded, q, action, from, to, page]);

  const filter = <T,>(set: (value: T) => void) => (value: T) => {
    set(value);
    setPage(0);
  };

  const entries = data?.entries ?? [];

  return (
    <Card
      title="Action Log"
      variant="admin"
      className="bg-card"
      bodyClassName="px-7.75 py-5"
      action={
        <button
          type="button"
          onClick={() => setExpanded((open) => !open)}
          aria-expanded={expanded}
          className="cursor-pointer text-subtitle font-bold text-primary hover:underline"
        >
          {expanded ? 'Collapse' : `Expand${data && data.totalEntries > 0 ? ` (${data.totalEntries.toLocaleString('en-US')})` : ''}`}
        </button>
      }
    >
      {expanded && (
        <div className="mb-4 flex flex-wrap items-end gap-3">
          <label className="flex min-w-60 flex-1 flex-col gap-1 text-caption font-medium">
            Search
            <input className={field} placeholder="Admin name, email or what changed" value={q} onChange={(e) => filter(setQ)(e.target.value)} />
          </label>
          <label className="flex flex-col gap-1 text-caption font-medium">
            Action
            <select className={field} value={action} onChange={(e) => filter(setAction)(e.target.value)}>
              <option value="">All</option>
              {ACTIONS.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-caption font-medium">
            From
            <input type="date" lang="en-US" className={field} value={from} onChange={(e) => filter(setFrom)(e.target.value)} />
          </label>
          <label className="flex flex-col gap-1 text-caption font-medium">
            To
            <input type="date" lang="en-US" className={field} value={to} onChange={(e) => filter(setTo)(e.target.value)} />
          </label>
        </div>
      )}

      {error && (
        <p role="alert" className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-caption text-rose-700">
          {error}
        </p>
      )}

      {entries.length === 0 ? (
        <p className="text-subtitle font-semibold text-placeholder">
          {loading ? 'Loading the log...' : 'No changes have been logged for these filters.'}
        </p>
      ) : (
        <ul className={`flex flex-col ${expanded ? 'gap-2' : 'gap-3.25'}`}>
          {entries.map((entry) => (
            <li
              key={entry.id}
              className="flex flex-col gap-1 rounded-tile border border-black/4 bg-surface px-5 py-3 text-ink shadow-chip-sm"
            >
              <span className="flex w-full flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-2">
                  <span className={`rounded-full px-2.5 py-0.5 text-caption font-bold ${ACTION_STYLE[entry.action] ?? 'bg-slate-100'}`}>
                    {entry.action}
                  </span>
                  <span className="text-body font-bold">{entry.actorName ?? 'Unknown'}</span>
                  <span className="text-caption text-slate-500">
                    {entry.actorRole === 'MAYOR' ? 'Mayor' : 'Admin'}
                    {expanded && entry.actorEmail ? ` · ${entry.actorEmail}` : ''}
                  </span>
                </span>
                <span className="text-subtitle tabular-nums">{formatDateTime(entry.createdAt)}</span>
              </span>
              <span className="text-subtitle font-medium">{entry.summary}</span>
            </li>
          ))}
        </ul>
      )}

      {expanded && data && data.totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-caption">
          <span>
            Page {data.page + 1} of {data.totalPages} · {data.totalEntries.toLocaleString('en-US')} entries
          </span>
          <div className="flex gap-2">
            <button type="button" disabled={page === 0} onClick={() => setPage(page - 1)} className="rounded-lg border border-slate-300 px-3 py-1.5 font-medium disabled:opacity-40">
              Previous
            </button>
            <button type="button" disabled={page + 1 >= data.totalPages} onClick={() => setPage(page + 1)} className="rounded-lg border border-slate-300 px-3 py-1.5 font-medium disabled:opacity-40">
              Next
            </button>
          </div>
        </div>
      )}
    </Card>
  );
}
