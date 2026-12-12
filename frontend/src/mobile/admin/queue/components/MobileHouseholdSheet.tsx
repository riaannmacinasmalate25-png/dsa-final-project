import { useState } from 'react';
import arrowUpRightIcon from '../../../../assets/admin/queue/arrow-up-right.svg';
import calendarIcon from '../../../../assets/admin/queue/calendar-grey.svg';
import checkIcon from '../../../../assets/admin/queue/check-white.svg';
import elderlyIcon from '../../../../assets/admin/queue/elderly.svg';
import familyIcon from '../../../../assets/admin/queue/family-group.svg';
import uploadIcon from '../../../../assets/admin/queue/file-upload.svg';
import heartIcon from '../../../../assets/admin/queue/heart-pulse.svg';
import houseIcon from '../../../../assets/admin/queue/house.svg';
import starLow from '../../../../assets/admin/queue/star-low.svg';
import starMid from '../../../../assets/admin/queue/star-mid.svg';
import starHigh from '../../../../assets/admin/queue/star-small.svg';
import wheelchairIcon from '../../../../assets/admin/queue/wheelchair.svg';
import closeIcon from '../../../../assets/close.svg';
import {
  VULNERABILITY_DOCUMENTS,
  type ClaimStatus,
  type HouseholdRequest,
  type QueuePriority,
  type Vulnerability,
} from '../../../../data/admin/queue';
import { DocumentCard } from '../../../../features/admin/queue/components/DocumentCard';
import { clockLabel, dateParts } from '../../../../features/admin/queue/requestFilters';
import { MobileBottomSheet } from '../../../features/queue/components/MobileBottomSheet';
import { MobileDocumentsPopup } from './MobileDocumentsPopup';

const TITLE_ID = 'mobile-household-title';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const PRIORITY_CHIP: Record<QueuePriority, { label: string; star: string; className: string }> = {
  high: { label: 'High Priority', star: starHigh, className: 'border-aq-chip-high-border bg-aq-chip-high text-aq-high-title' },
  mid: { label: 'Mid Priority', star: starMid, className: 'border-aq-mid bg-aq-mid/40 text-aq-mid-title' },
  low: { label: 'Low Priority', star: starLow, className: 'border-aq-low-card bg-aq-low-card/40 text-aq-low-title' },
};

const VULNERABILITY_CHIP: Record<Vulnerability, { label: string; icon: string; className: string; iconClass: string }> = {
  senior: { label: 'Senior Citizen', icon: elderlyIcon, className: 'border-aq-senior-border bg-aq-senior text-aq-senior-ink', iconClass: 'size-4.75' },
  pwd: { label: 'Person with Disability (PWD)', icon: wheelchairIcon, className: 'border-aq-pwd-border bg-aq-pwd text-primary', iconClass: 'size-4' },
  'single-parent': { label: 'Single Parent', icon: familyIcon, className: 'border-aq-senior-border bg-aq-senior text-aq-senior-ink', iconClass: 'size-4.75' },
  pregnant: { label: 'Pregnant / Lactating', icon: heartIcon, className: 'border-aq-pwd-border bg-aq-pwd text-primary', iconClass: 'size-4' },
  children: { label: 'Children', icon: familyIcon, className: 'border-aq-senior-border bg-aq-senior text-aq-senior-ink', iconClass: 'size-4.75' },
};

/** "Dec 9, 2026 | 08:15 AM" from 2026-12-09T08:15. */
function submittedLabel(at: string) {
  const [date, time] = at.split('T');
  const { y, m, d } = dateParts(date);
  return `${MONTHS[m]} ${d}, ${y} | ${clockLabel(time).replace(/(AM|PM)$/, ' $1')}`;
}

function SectionTitle({ icon, iconClass, children }: { icon: string; iconClass: string; children: string }) {
  return (
    <h3 className="flex items-center gap-1.5 text-aq-section m-type-section-header">
      <img src={icon} alt="" className={iconClass} />
      {children}
    </h3>
  );
}

function Field({ label, value, bold = false }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm text-aq-section">{label}</span>
      <span className={`flex min-h-8 items-center rounded-md border border-aq-field-border bg-dropzone px-3.75 py-1 text-sm text-black ${bold ? 'font-bold' : ''}`}>
        {value}
      </span>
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
 * Household Details sheet (Figma 1925:22134): request summary, household information, declared vulnerabilities
 * and the uploaded IDs. View All Documents (1925:22376) opens the IDs full size (1925:22378);
 * Close and Mark as Claimed (1925:22331 / 1925:22334) sit at the bottom, the same width.
 */
export function MobileHouseholdSheet({ request, status, onMarkClaimed, onClose }: MobileHouseholdSheetProps) {
  const [documentsOpen, setDocumentsOpen] = useState(false);
  const priority = PRIORITY_CHIP[request.priority];
  // Live requests carry their uploaded IDs; the sample rows fall back to the sample images.
  const documents =
    request.documents ??
    request.vulnerabilities.flatMap((item) => (VULNERABILITY_DOCUMENTS[item] ? [VULNERABILITY_DOCUMENTS[item]] : []));
  const claimed = status === 'claimed';

  return (
    <>
      <MobileBottomSheet labelledBy={TITLE_ID} onClose={onClose} className="h-[calc(100dvh-24px)] font-sans">
        {(close) => (
          <>
            <header className="relative flex shrink-0 items-center gap-2.5 border-b border-aq-rule px-5.5 pt-7.5 pb-3">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-aq-avatar">
                <img src={familyIcon} alt="" className="size-8.5" />
              </span>
              <div>
                <h2 id={TITLE_ID} className="text-black m-type-card-title">
                  Household Details
                </h2>
                <p className="font-display text-sm leading-none text-black">
                  <strong>REF: </strong>
                  {request.referenceNo}
                </p>
              </div>
              <button
                type="button"
                onClick={close}
                aria-label="Close household details"
                className="m-btn-icon absolute top-6 right-5 cursor-pointer border border-aq-box-border bg-white hover:bg-black/5"
              >
                <img src={closeIcon} alt="" className="size-3" />
              </button>
            </header>

            <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-3.5 pt-3 pb-4">
              <div className="rounded-md border border-aq-box-border bg-dropzone px-3 py-2.5">
                <div className="flex items-center gap-1.5">
                  <span className={`flex h-6 items-center gap-1 rounded-full border px-1.5 ${priority.className} m-type-pill`}>
                    <img src={priority.star} alt="" className="h-3.5 w-3.75" />
                    {priority.label}
                  </span>
                  <span className="flex h-6 items-center rounded-full border border-aq-chip-queue-border bg-aq-chip-queue px-1.75 text-primary m-type-pill">
                    Queue No. {request.queueNo}
                  </span>
                  <span
                    className={`ml-auto flex h-6.5 w-17.5 items-center justify-center rounded-card font-display text-xs ${
                      claimed ? 'bg-aq-claimed text-aq-claimed-ink' : 'bg-aq-unclaimed text-black'
                    }`}
                  >
                    {claimed ? 'Claimed' : 'Unclaimed'}
                  </span>
                </div>
                <p className="mt-2 flex items-center gap-1.5 text-xs text-aq-submitted">
                  <img src={calendarIcon} alt="" className="size-5" />
                  Submitted {submittedLabel(request.submittedAt)}
                </p>
              </div>

              <SectionTitle icon={houseIcon} iconClass="size-4.5">HOUSEHOLD INFORMATION</SectionTitle>
              <div className="flex flex-col gap-2.5 px-1">
                <Field label="Representative Name" value={request.representative} bold />
                <Field label="Contact Number" value={request.contact} />
                <Field label="Address" value={request.address} />
              </div>

              <SectionTitle icon={heartIcon} iconClass="size-5">DECLARED VULNERABILITIES</SectionTitle>
              <div className="flex flex-wrap gap-1.5 px-1">
                {request.vulnerabilities.length === 0 ? (
                  <span className="text-xs text-aq-section">None declared</span>
                ) : (
                  request.vulnerabilities.map((item) => {
                    const chip = VULNERABILITY_CHIP[item];
                    return (
                      <span key={item} className={`flex h-7.5 items-center gap-1.5 rounded-md border px-2 text-sm ${chip.className}`}>
                        <img src={chip.icon} alt="" className={chip.iconClass} />
                        {chip.label}
                      </span>
                    );
                  })
                )}
              </div>

              <div className="flex items-center justify-between">
                <SectionTitle icon={uploadIcon} iconClass="size-5">UPLOADED DOCUMENTATION</SectionTitle>
                {documents.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setDocumentsOpen(true)}
                    aria-haspopup="dialog"
                    className={`m-btn-compact cursor-pointer border border-aq-box-border text-black transition ${ documentsOpen ? 'bg-aq-tab' : 'bg-dropzone hover:bg-aq-tab' }`}
                  >
                    View All Documents (Full Size)
                    <img src={arrowUpRightIcon} alt="" className="size-3" />
                  </button>
                )}
              </div>
              <div className="flex flex-col gap-3.5 px-1.5">
                {documents.length === 0 ? (
                  <span className="text-xs text-aq-section">No documents uploaded</span>
                ) : (
                  documents.map((document) => <DocumentCard key={document.name} document={document} size="small" />)
                )}
              </div>
            </div>

            <footer className="flex shrink-0 gap-3 border-t border-aq-rule bg-white px-5 pt-3 pb-4">
              <button
                type="button"
                onClick={close}
                className="m-btn min-w-0 flex-1 basis-0 cursor-pointer border border-aq-close-border bg-aq-close text-aq-close-ink transition hover:bg-aq-menu-hover"
              >
                Close
              </button>
              <button
                type="button"
                onClick={onMarkClaimed}
                disabled={claimed}
                className={`m-btn min-w-0 flex-1 basis-0 text-white transition ${ claimed ? 'cursor-default bg-aq-claim-pressed' : 'cursor-pointer bg-aq-claim hover:bg-aq-claim-pressed active:bg-aq-claim-pressed' }`}
              >
                <img src={checkIcon} alt="" className="size-6" />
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
