import { useRef } from 'react';
import checkGreenIcon from '../../../../assets/admin/queue/check-green.svg';
import docsIcon from '../../../../assets/admin/queue/docs.svg';
import type { HouseholdRequest, QueuePriority } from '../../../../data/admin/queue';
import { MobileDistributionCard, MobileStatusBadge, useDismiss, type StatusTone } from '../../shared';
import { PRIORITY_TAG } from './priorityTag';
import { scheduleCaption } from './requestLabels';

/** Priority pill colours from the ticket status tokens: high red, mid orange, low blue. */
const PRIORITY_TONE: Record<QueuePriority, StatusTone> = { high: 'danger', mid: 'ready', low: 'dispatched' };

interface MobileRequestCardProps {
  request: HouseholdRequest;
  menuOpen: boolean;
  onToggleMenu: () => void;
  onOpenDetails: () => void;
  onMarkClaimed: () => void;
}

/**
 * One household request (Figma 2537:13465): queue chip, reference number and "Batch · date · time" caption on the
 * left, the assigned package under them, and on the right the priority and claim pills over View Details
 * (pressed state 2537:12840). View Details opens the same menu as before: Household Details or Mark as Claimed.
 */
export function MobileRequestCard({ request, menuOpen, onToggleMenu, onOpenDetails, onMarkClaimed }: MobileRequestCardProps) {
  const claimed = request.status === 'claimed';
  const ref = useRef<HTMLDivElement>(null);
  useDismiss(menuOpen, ref, onToggleMenu);

  return (
    <div ref={ref} className="relative">
      <MobileDistributionCard
        title={request.referenceNo}
        leading={
          <span className="flex h-6 shrink-0 items-center rounded-lg bg-surface px-2 text-ink tabular-nums m-type-pill">{request.queueNo}</span>
        }
        caption={scheduleCaption(request)}
        aside={
          <>
            <MobileStatusBadge label={PRIORITY_TAG[request.priority].label} tone={PRIORITY_TONE[request.priority]} />
            <MobileStatusBadge
              label={claimed ? 'Claimed' : 'Unclaimed'}
              tone={claimed ? 'success' : 'pending'}
              icon={claimed ? checkGreenIcon : undefined}
            />
            <button
              type="button"
              onClick={onToggleMenu}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              className={`m-btn-compact cursor-pointer border text-ticket-ink transition ${
                menuOpen ? 'border-primary bg-aq-menu-hover' : 'border-rq-outline bg-card hover:bg-aq-menu-hover'
              }`}
            >
              View Details
            </button>
          </>
        }
      >
        <p className="text-ink m-type-row-title font-bold">{request.packageName || 'No package assigned yet'}</p>
        {request.packageContents && <p className="mt-0.5 text-muted m-type-caption">{request.packageContents}</p>}
      </MobileDistributionCard>

      {menuOpen && (
        <div
          role="menu"
          aria-label={`Actions for ${request.referenceNo}`}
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
    </div>
  );
}
