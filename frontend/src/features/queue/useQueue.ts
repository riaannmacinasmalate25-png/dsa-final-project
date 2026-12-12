import { useCallback, useEffect, useRef, useState } from 'react';
import type { QueueEntry } from '../../data/queue';
import { formatDate } from '../../lib/dates';
import type { QueueStatus } from '../../types/dashboard';
import { toQueuePriority } from '../../services/adminQueue';
import { fetchQueue, type QueueEntryDto } from '../../services/reliefRequests';

/** How often the public queue refreshes on its own. */
const REFRESH_MS = 15_000;

const TO_BE_ANNOUNCED = 'To be announced';

/** HIGH -> "High", MEDIUM -> "Medium", LOW -> "Neutral" (the design's word for regular priority). */
const PRIORITY_LABEL: Record<string, string> = { HIGH: 'High', MEDIUM: 'Medium', LOW: 'Neutral' };

/** "2026-11-20" -> "11/20/2026" */
function formatScheduleDate(iso: string | null): string {
  if (!iso) return TO_BE_ANNOUNCED;
  const [year, month, day] = iso.split('-').map(Number);
  if (!year || !month || !day) return TO_BE_ANNOUNCED;
  return formatDate(iso);
}

/** "09:30:00" -> "9:30 AM" */
function formatScheduleTime(time: string | null): string {
  if (!time) return '';
  const [hours, minutes] = time.split(':').map(Number);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return '';
  return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

function toQueueEntry(dto: QueueEntryDto): QueueEntry {
  return {
    // Rows are keyed by place in line; the public page shows names, not reference numbers.
    reference: `#${dto.queueNumber ?? dto.name}`,
    name: dto.name,
    referenceNo: dto.referenceNumber,
    prioritization: PRIORITY_LABEL[dto.priorityLevel?.toUpperCase()] ?? 'Neutral',
    priority: toQueuePriority(dto.priorityLevel),
    scheduleDate: formatScheduleDate(dto.scheduleDate),
    scheduleTime: dto.scheduleDate ? formatScheduleTime(dto.scheduleTime) : '',
    site: dto.site?.trim() || TO_BE_ANNOUNCED,
    queueNumber: dto.queueNumber == null ? '—' : String(dto.queueNumber),
  };
}

export type QueueLoadState = 'loading' | 'ready' | 'error';

/**
 * Live public queue from GET /api/relief-requests/public-queue. Refreshes every 15 s,
 * and right away when reload() is called (e.g. after a request is submitted).
 */
export function useQueue() {
  const [entries, setEntries] = useState<readonly QueueEntry[]>([]);
  const [state, setState] = useState<QueueLoadState>('loading');
  const controllerRef = useRef<AbortController | null>(null);

  const reload = useCallback(() => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    fetchQueue(controller.signal)
      .then((list) => {
        setEntries(list.map(toQueueEntry));
        setState('ready');
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        // Keep showing the last good list if a refresh fails; only show the error when there is nothing yet.
        setState((current) => (current === 'ready' ? 'ready' : 'error'));
      });
  }, []);

  useEffect(() => {
    reload();
    const timer = window.setInterval(reload, REFRESH_MS);
    return () => {
      window.clearInterval(timer);
      controllerRef.current?.abort();
    };
  }, [reload]);

  return { entries, state, reload };
}

/** Service counter shown on the Now Serving card. There is one line for now; an admin setting can replace this later. */
const SERVICE_LINE = 'Line 1';

/**
 * Now Serving card data from the live queue: #1 in line is being served, #2 is up next.
 * Returns null when nobody is waiting.
 */
export function toQueueStatus(entries: readonly QueueEntry[]): QueueStatus | null {
  const [current, next] = entries;
  if (!current) return null;
  return {
    line: SERVICE_LINE,
    priority: current.prioritization,
    nowServing: current.name ?? current.reference,
    upNext: next ? (next.name ?? next.reference) : '—',
  };
}

/**
 * Live "Now Serving" data for the dashboard banners: #1 and #2 of the public queue (names, not references).
 * status is null when nobody is waiting; loading is true until the queue has loaded once.
 */
export function useQueueStatus() {
  const { entries, state } = useQueue();
  return { status: toQueueStatus(entries), loading: state === 'loading' };
}
