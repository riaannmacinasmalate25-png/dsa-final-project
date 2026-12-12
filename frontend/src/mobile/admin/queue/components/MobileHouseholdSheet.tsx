import { useState, type ReactNode } from 'react';
import checkGreenIcon from '../../../../assets/admin/queue/check-green.svg';
import {
  VULNERABILITY_DOCUMENTS,
  type ClaimStatus,
  type HouseholdRequest,
  type QueuePriority,
  type Vulnerability,
} from '../../../../data/admin/queue';
import { MobileBottomSheet } from '../../../features/queue/components/MobileBottomSheet';
import { MobileStatusBadge, type StatusTone } from '../../shared';
import { MobileDocumentsPopup } from './MobileDocumentsPopup';
import { PRIORITY_TAG } from './priorityTag';
import { batchName, shortScheduleDate } from './requestLabels';

const TITLE_ID = 'mobile-household-title';

const PRIORITY_TONE: Record<QueuePriority, StatusTone> = { high: 'danger', mid: 'ready', low: 'dispatched' };

const VULNERABILITY_BADGE: Record<Vulnerability, { label: string; tone: StatusTone }> = {
  senior: { label: 'Senior Citizen', tone: 'pending' },
  pwd: { label: 'PWD', tone: 'danger' },
  'single-parent': { label: 'Single Parent', tone: 'dispatched' },
  pregnant: { label: 'Pregnant / Lactating', tone: 'dispatched' },
  children: { label: 'Children', tone: 'dispatched' },
};

function Field({ label, children, className = '' }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={`flex min-w-0 flex-col gap-0.5 px-3 py-2.5 ${className}`}>
      <span className="text-muted m-type-caption">{label}</span>
      <span className="break-words text-ink tabular-nums m-type-label">{children}</span>
    </div>
  );
}

interface MobileHouseholdSheetProps {
  request: HouseholdRequest;
  status: ClaimStatus;
  onMarkClaimed: () => void;
  onClose: () => void;
}

/**
 * Household Distribution Details sheet (Figma 2577:27681): navy header, request summary, the head of household,
 * the family members, the assigned relief package and Mark as Claimed (2537:12831) at the bottom.
 * Only fields the backend sends are shown; a field it does not send shows a dash. The uploaded IDs keep their
 * button under the package, which opens the full-size viewer as before.
 */
export function MobileHouseholdSheet({ request, status, onMarkClaimed, onClose }: MobileHouseholdSheetProps) {
  const [documentsOpen, setDocumentsOpen] = useState(false);
  const claimed = status === 'claimed';
  // Live requests carry their uploaded IDs; the sample rows fall back to the sample images.
  const documents =
    request.documents ??
    request.vulnerabilities.flatMap((item) => (VULNERABILITY_DOCUMENTS[item] ? [VULNERABILITY_DOCUMENTS[item]] : []));
  const scheduled = shortScheduleDate(request.scheduleIso);
  const headcount = request.householdSize ?? null;
  const memberCount = headcount != null ? Math.max(headcount - 1, 0) : null;
  const members = request.members ?? [];

  return (
    <>
      <MobileBottomSheet labelledBy={TITLE_ID} onClose={onClose} className="h-[calc(100dvh-24px)] overflow-hidden font-sans">
        {(close) => (
          <>
            <header className="relative shrink-0 bg-navy px-6 pt-8 pb-4 text-white">
              <h2 id={TITLE_ID} className="pr-10 m-type-card-title">
                Household Distribution Details
              </h2>
              <p className="mt-0.5 pr-10 text-white/90 m-type-caption">Registered Head of Household &amp; Family Members Profile</p>
              <button
                type="button"
                onClick={close}
                aria-label="Close household details"
                className="m-btn-icon absolute top-5 right-4 cursor-pointer text-white hover:bg-white/15"
              >
                <svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </header>

            <div className="m-page-x flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pt-3 pb-4">
              <div className="flex items-center gap-3 rounded-xl border border-catalog-border bg-card p-3">
                <span className="flex h-7.5 shrink-0 items-center rounded-lg bg-navy px-2 text-white tabular-nums m-type-row-title font-bold">
                  {request.queueNo}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-ink tabular-nums m-type-row-title font-bold">{request.referenceNo}</p>
                  <p className="text-muted tabular-nums m-type-caption">
                    {[request.batchNumber != null ? batchName(request.batchNumber) : null, scheduled]
                      .filter((part): part is string => Boolean(part))
                      .join(' • ')}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  {headcount != null && <span className="text-navy tabular-nums m-type-caption font-medium">Total Headcount: {headcount}</span>}
                  <MobileStatusBadge
                    label={claimed ? 'Claimed' : 'Unclaimed'}
                    tone={claimed ? 'success' : 'pending'}
                    icon={claimed ? checkGreenIcon : undefined}
                  />
                </div>
              </div>

              <section aria-label="Head of household" className="overflow-hidden rounded-xl border border-catalog-border bg-white">
                <div className="flex items-center justify-between gap-2 bg-card px-3 py-2.5">
                  <h3 className="text-navy m-type-section-header">Head of Household Information</h3>
                  {request.age != null && <span className="shrink-0 text-ink tabular-nums m-type-caption">{request.age} yrs old</span>}
                </div>
                <div className="grid grid-cols-3 divide-x divide-catalog-border border-t border-catalog-border">
                  <Field label="Surname">{request.lastName ?? '—'}</Field>
                  <Field label="First Name">{request.firstName ?? '—'}</Field>
                  <Field label="Middle Name">{request.middleInitial ?? '—'}</Field>
                </div>
                <div className="grid grid-cols-3 divide-x divide-catalog-border border-t border-catalog-border">
                  <Field label="Age">{request.age != null ? `${request.age} yrs old` : '—'}</Field>
                  <Field label="Contact Number" className="col-span-2">
                    {request.contact}
                  </Field>
                </div>
                <div className="border-t border-catalog-border">
                  <Field label="Address">{request.address}</Field>
                </div>
                <div className="flex flex-col gap-1.5 border-t border-catalog-border px-3 py-2.5">
                  <span className="text-muted m-type-caption">Vulnerabilities</span>
                  <div className="flex flex-wrap gap-1.5">
                    {request.vulnerabilities.length === 0 ? (
                      <span className="text-ink m-type-label">None declared</span>
                    ) : (
                      request.vulnerabilities.map((item) => (
                        <MobileStatusBadge key={item} label={VULNERABILITY_BADGE[item].label} tone={VULNERABILITY_BADGE[item].tone} />
                      ))
                    )}
                  </div>
                </div>
              </section>

              <section aria-label="Household members" className="rounded-xl border border-catalog-border bg-white p-3">
                <h3 className="text-navy m-type-section-header">Household Members Information</h3>
                {memberCount != null && headcount != null && (
                  <p className="mt-0.5 text-muted tabular-nums m-type-caption font-bold">
                    {memberCount} Member(s) - {headcount} Total Headcount
                  </p>
                )}
                {members.length > 0 ? (
                  <ul className="mt-3 flex flex-col gap-2">
                    {members.map((member, index) => {
                      const tag = member.vulnerability ? VULNERABILITY_BADGE[member.vulnerability] : null;
                      return (
                        <li key={`${member.name}-${index}`} className="flex items-center gap-2 rounded-xl border border-catalog-border bg-card p-3">
                          <div className="min-w-0 flex-1">
                            <p className="text-navy m-type-row-title font-bold">
                              #{index + 1} {member.name}
                            </p>
                            <p className="text-muted tabular-nums m-type-caption">
                              Birthday : {member.birthday ?? '—'}
                              {member.age != null ? ` | ${member.age} yrs old` : ''}
                            </p>
                          </div>
                          <MobileStatusBadge label={tag?.label ?? 'None'} tone={tag?.tone ?? 'dispatched'} />
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="mt-3 text-muted m-type-label">Member details have not been recorded.</p>
                )}
              </section>

              <section aria-label="Assigned relief package" className="rounded-xl border border-catalog-border bg-card p-3">
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-muted m-type-caption">Assigned Relief Package</p>
                    <p className="mt-0.5 text-ink m-type-row-title font-bold">{request.packageName || 'No package assigned yet'}</p>
                    {request.packageContents && <p className="mt-1 text-ticket-ink m-type-caption">Includes: {request.packageContents}</p>}
                  </div>
                  <div className="flex shrink-0 flex-col items-center gap-1">
                    <span className="text-muted m-type-caption">Priority Level</span>
                    <MobileStatusBadge label={PRIORITY_TAG[request.priority].label} tone={PRIORITY_TONE[request.priority]} />
                  </div>
                </div>
                {documents.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setDocumentsOpen(true)}
                    aria-haspopup="dialog"
                    className="m-btn-compact mt-3 w-full cursor-pointer border border-ink bg-white text-ink hover:bg-surface"
                  >
                    View Uploaded Documents ({documents.length})
                  </button>
                )}
              </section>
            </div>

            <footer className="m-page-x shrink-0 border-t border-catalog-border bg-white pt-3 pb-4">
              <button
                type="button"
                onClick={onMarkClaimed}
                disabled={claimed}
                className="m-btn w-full cursor-pointer bg-navy text-white transition hover:brightness-125 disabled:cursor-default disabled:opacity-60 disabled:hover:brightness-100"
              >
                {claimed ? 'Claimed' : 'Mark as Claimed'}
              </button>
            </footer>
          </>
        )}
      </MobileBottomSheet>
      {documentsOpen && <MobileDocumentsPopup documents={documents} onClose={() => setDocumentsOpen(false)} />}
    </>
  );
}
