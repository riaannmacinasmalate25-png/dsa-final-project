import { useState } from 'react';
import ribbonIcon from '../../../assets/admin/queue/relief/ribbon.svg';
import type { ClaimStatus, HouseholdRequest } from '../../../data/admin/queue';
import { useAdminQueue } from '../../../features/admin/queue/useAdminQueue';
import { setReliefBannerActive, useReliefStatus } from '../../../lib/reliefBanner';
import { batchLabel, releasedLabel } from '../../../services/adminQueue';
import { MobileHouseholdSheet } from './components/MobileHouseholdSheet';
import {
  MobileDistributionConfigCard,
  MobilePriorityStatCard,
  MobileQueueOverviewCard,
} from './components/MobileQueueSummary';
import { MobileRequestHistory } from './components/MobileRequestHistory';
import { ManageSponsorsModal } from '../../../features/admin/sponsors/ManageSponsorsModal';

/**
 * Smaller "Activate Relief Goods Banner" switch, same behaviour as desktop: on opens registration
 * (a new batch after a closed one), off closes it and clears claimed records. Stored on the server.
 */
function MobileReliefBannerToggle({ onChanged }: { onChanged: () => void }) {
  const status = useReliefStatus();
  const active = status?.open ?? false;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggle = async () => {
    if (busy || !status) return;
    if (
      active &&
      !window.confirm(
        `Close registration for ${batchLabel(status.batchNumber)}?\n\nThe public form will stop accepting requests, and claimed records will be cleared from the list.`,
      )
    ) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await setReliefBannerActive(!active);
      onChanged();
    } catch {
      setError("Couldn't change the banner. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-w-0 flex-col items-stretch">
      <button
        type="button"
        role="switch"
        aria-checked={active}
        aria-busy={busy}
        disabled={busy || !status}
        onClick={() => void toggle()}
        className="m-btn-compact w-full cursor-pointer bg-ink text-white transition hover:brightness-125 disabled:cursor-wait disabled:opacity-70"
      >
        <span aria-hidden className={`size-3 rounded-full transition-colors ${active ? 'bg-success' : 'bg-danger'}`} />
        <span className="m-btn-label">Activate Relief Goods Banner</span>
      </button>
      <span className="mt-0.5 m-type-caption text-black/70">
        {status ? `${batchLabel(status.batchNumber)} · ${active ? 'Registration open' : 'Registration closed'}` : 'Loading…'}
      </span>
      {error && (
        <span role="alert" className="m-type-caption text-aq-high-title">
          {error}
        </span>
      )}
    </div>
  );
}

/**
 * Mobile admin Relief Goods Distribution (Figma 1789:16359). Same live data and features as the desktop admin queue:
 * the banner switch, the editable distribution settings, the queue overview, totals per priority, the release history
 * and the request list, whose View Details menu opens Household Details or marks the request as claimed.
 */
export function MobileAdminQueuePage() {
  const { overview, batches, requests, state, reload, markClaimed, claimError, viewBatch, setViewBatch } = useAdminQueue();
  const [detailsId, setDetailsId] = useState<number | null>(null);
  const [managingSponsors, setManagingSponsors] = useState(false);

  const statusOf = (request: HouseholdRequest): ClaimStatus => request.status;
  const details = requests.find((request) => request.id === detailsId);
  const totals =
    viewBatch != null
      ? {
          high: requests.filter((r) => r.priority === 'high').length,
          mid: requests.filter((r) => r.priority === 'mid').length,
          low: requests.filter((r) => r.priority === 'low').length,
        }
      : (overview?.priorityTotals ?? { high: 0, mid: 0, low: 0 });
  const viewed = viewBatch != null ? batches.find((b) => b.batchNumber === viewBatch) : undefined;
  const viewedReleased = viewed ? releasedLabel(viewed.openedAt) : null;

  return (
    <div className="flex flex-col bg-white px-4 pt-3.75 pb-8 font-sans">
      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={() => setManagingSponsors(true)}
          className="m-btn-compact w-full cursor-pointer rounded-full! border border-rq-outline bg-surface font-semibold text-black transition-colors hover:bg-rq-outline-hover"
        >
          <img src={ribbonIcon} alt="" width={19} height={19} />
          Manage Sponsors
        </button>
        <MobileReliefBannerToggle onChanged={reload} />
      </div>

      {(state === 'error' || claimError) && (
        <p role="alert" className="mt-3 rounded-md border border-aq-high-border bg-aq-high/40 px-3 py-2 text-xs text-black">
          {claimError ?? "Couldn't reach the server, so these numbers may be out of date."}{' '}
          <button type="button" onClick={reload} className="cursor-pointer font-bold text-primary underline">
            Try again
          </button>
        </p>
      )}

      <div className="mt-3.5 flex flex-col gap-3.25">
        <MobileDistributionConfigCard distribution={overview?.distribution ?? null} onSaved={reload} />
        <MobileQueueOverviewCard serving={overview?.serving ?? null} next={overview?.next ?? null} />
      </div>
      <div className="mt-3 flex flex-col gap-3.5">
        <MobilePriorityStatCard priority="high" total={totals.high} />
        <MobilePriorityStatCard priority="mid" total={totals.mid} />
        <MobilePriorityStatCard priority="low" total={totals.low} />
      </div>

      {viewBatch != null && (
        <p className="mt-4 rounded-md border border-aq-overview-border bg-aq-tab px-3 py-2 text-xs text-black">
          Viewing history: <b>{batchLabel(viewBatch)}</b>
          {viewedReleased ? `, released ${viewedReleased}` : ''}.{' '}
          <button type="button" onClick={() => setViewBatch(null)} className="cursor-pointer font-bold text-primary underline">
            Back to current queue
          </button>
        </p>
      )}

      <div className="mt-5">
        <MobileRequestHistory
          requests={requests}
          statusOf={statusOf}
          onMarkClaimed={(id) => void markClaimed(id)}
          onOpenDetails={setDetailsId}
          emptyMessage={state === 'loading' ? 'Loading requests…' : state === 'error' && requests.length === 0 ? "Couldn't load requests." : undefined}
          batches={batches}
          viewBatch={viewBatch}
          onViewBatch={setViewBatch}
        />
      </div>

      {managingSponsors && <ManageSponsorsModal mobile onClose={() => setManagingSponsors(false)} />}

      {details && (
        <MobileHouseholdSheet
          request={details}
          status={statusOf(details)}
          onMarkClaimed={() => void markClaimed(details.id)}
          onClose={() => setDetailsId(null)}
        />
      )}
    </div>
  );
}
