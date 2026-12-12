import { useState, type ReactNode } from 'react';
import closeIcon from '../../../assets/close.svg';
import phoneIcon from '../../../assets/incident-report/phone.png';
import pinIcon from '../../../assets/incident-report/pin.png';
import userIcon from '../../../assets/incident-report/user.png';
import chevronIcon from '../../../assets/admin/incident-report/chevron-down.svg';
import dateTimeIcon from '../../../assets/admin/incident-report/date-time.svg';
import magnifierIcon from '../../../assets/admin/incident-report/magnifier-plus.svg';
import roleIcon from '../../../assets/admin/incident-report/role.svg';
import { RESPONSE_UNIT_OPTIONS, REVIEW_STATUSES, type IncidentReportDetail } from '../../../data/admin/incidentReports';
import { INCIDENT_CATEGORIES, INCIDENT_PRIORITIES } from '../../../data/incidentReport';
import { DispatchSafetyAssessment } from '../../../features/admin/incident-report/components/DispatchSafetyAssessment';
import type { ReviewDecisionValues } from '../../../features/admin/incident-report/components/ReviewDecisionFooter';
import { StatusMenu } from '../../../features/admin/incident-report/components/StatusMenu';
import type { IncidentTicket } from '../../../types/dashboard';
import { MobileTicketCategory, MobileTicketPriority, MobileTicketStatus } from '../../features/incident-report/track/MobileTicketCard';
import { MobileBottomSheet } from '../../features/queue/components/MobileBottomSheet';

interface MobileReportReviewSheetProps {
  ticket: IncidentTicket;
  detail: IncidentReportDetail;
  responseUnitOptions?: readonly string[];
  saving?: boolean;
  saveError?: string | null;
  onFinish?: (values: ReviewDecisionValues) => Promise<void> | void;
  onClose: () => void;
  /** Replaces the editable decision footer (Mayor view: the saved decision as text and Download Report). */
  readOnlyFooter?: ReactNode;
}

const TITLE_ID = 'mobile-report-review-title';

const PRIORITY_TEXT = {
  critical: 'text-priority-critical',
  high: 'text-warning',
  medium: 'text-primary',
  low: 'text-success',
} as const;

function Section({ number, title, aside, children }: { number: number; title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col rounded-sheet bg-card px-4 pt-4 pb-4 shadow-raised">
      <header className="flex items-start justify-between gap-2">
        <h3 className="text-review-section uppercase m-type-section-header">
          {number}. {title}
        </h3>
        {aside}
      </header>
      {children}
    </section>
  );
}

function Field({ icon, label, value, iconClass = 'size-5' }: { icon: string; label: string; value: string; iconClass?: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex size-8 shrink-0 items-center justify-center">
        <img src={icon} alt="" className={iconClass} />
      </span>
      <div className="flex min-w-0 flex-col">
        <span className="text-inv-2xs font-extrabold text-review-label uppercase">{label}</span>
        <span className="text-base leading-tight font-bold text-ink-soft">{value}</span>
      </div>
    </div>
  );
}

/**
 * View Report on mobile (Figma 1956:24337): the whole report in a sheet that slides up over the list,
 * with editable Admin Decision / Status, Assigned Response Unit, and Remarks persisted on Finish.
 */
export function MobileReportReviewSheet({
  ticket,
  detail,
  responseUnitOptions = RESPONSE_UNIT_OPTIONS,
  saving = false,
  saveError = null,
  onFinish,
  onClose,
  readOnlyFooter,
}: MobileReportReviewSheetProps) {
  const category = INCIDENT_CATEGORIES.find((choice) => choice.value === detail.category);
  const priority = INCIDENT_PRIORITIES.find((choice) => choice.value === ticket.priority);
  const [status, setStatus] = useState(detail.decision);
  const [responseUnit, setResponseUnit] = useState(detail.responseUnit);
  const [officerInCharge, setOfficerInCharge] = useState(detail.officerInCharge);
  const [remarks, setRemarks] = useState(detail.remarks);
  const [statusOpen, setStatusOpen] = useState(false);
  const [fullEvidenceOpen, setFullEvidenceOpen] = useState(false);
  const currentStatus = REVIEW_STATUSES.find((option) => option.value === status) ?? REVIEW_STATUSES[0];
  const unitChoices =
    responseUnit && !responseUnitOptions.includes(responseUnit)
      ? [responseUnit, ...responseUnitOptions]
      : responseUnitOptions;
  const isVideo = Boolean(
    detail.evidence &&
      (detail.evidence.contentType?.startsWith('video/') || /\.(mp4|mov|webm)$/i.test(detail.evidence.fileName)),
  );

  return (
    <MobileBottomSheet labelledBy={TITLE_ID} onClose={onClose} className="h-[calc(100dvh-24px)]">
      {(close) => {
        const handleFinish = () => {
          if (saving || !onFinish) return;
          void onFinish({
            decision: status,
            responseUnit,
            // Mobile has no responder fields; keep what desktop saved.
            responderName: detail.responderName,
            responderContact: detail.responderContact,
            officerInCharge,
            remarks,
          });
        };
        return (
          <div className="flex min-h-0 flex-1 flex-col">
            <header className="relative shrink-0 border-b border-black/25 px-4 pt-8 pb-4">
              <p className="text-xs font-black text-review-label">REPORT REVIEW</p>
              <h2 id={TITLE_ID} className="text-ink-soft m-type-page-title">
                {ticket.id}
              </h2>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <MobileTicketPriority priority={ticket.priority} />
                <MobileTicketCategory label={ticket.category} />
                <MobileTicketStatus status={ticket.status} />
              </div>
              <button
                type="button"
                onClick={close}
                aria-label="Close report"
                className="m-btn-icon absolute top-7 right-4 cursor-pointer hover:bg-black/5"
              >
                <img src={closeIcon} alt="" className="size-3.5" />
              </button>
            </header>

            <div className="flex flex-1 flex-col gap-4 overflow-y-auto bg-white px-3.5 py-4">
              <Section
                number={1}
                title="Reporter Information & Submission Metadata"
                aside={
                  <span className="shrink-0 rounded-pill bg-review-meta px-2.5 py-1 text-review-meta-ink m-type-pill">
                    Submitted: {detail.submittedAt}
                  </span>
                }
              >
                <div className="mt-4 flex flex-col gap-3 pl-1">
                  <Field icon={userIcon} label="Full Name" value={detail.reporter.name} />
                  <Field icon={roleIcon} label="Affiliation/Role" value={detail.reporter.role} iconClass="size-6" />
                  <Field icon={phoneIcon} label="Mobile Number" value={detail.reporter.mobile} iconClass="size-5.5" />
                </div>
                <hr className="mt-4 border-ticket-rule" />
                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-review-muted">Public Log Privacy Preference:</p>
                  <span className="rounded-pill bg-review-meta px-2.5 py-1 text-review-pill-ink m-type-pill">{detail.privacy}</span>
                </div>
              </Section>

              <Section number={2} title="Incident Classification & Priority Assessment">
                <div className="mt-4 flex flex-col gap-3">
                  {category && (
                    <div className="flex flex-col items-center rounded-search border border-review-box-border bg-review-box py-3">
                      <span className="text-xs font-extrabold text-review-label">INCIDENT CATEGORY</span>
                      <span className="mt-2 flex items-center gap-3">
                        <img src={category.icon} alt="" className="size-7" />
                        <span className="text-2xl font-black text-ink-soft">{category.label}</span>
                      </span>
                      {detail.subCategory && (
                        <span className="mt-1 text-xs font-bold text-primary">{detail.subCategory}</span>
                      )}
                    </div>
                  )}
                  {priority && (
                    <div className="flex flex-col items-center rounded-search border border-review-box-border bg-review-box py-3">
                      <span className="text-xs font-extrabold text-review-label">URGENCY / PRIORITY LEVEL</span>
                      <span className="mt-2 flex items-start gap-2">
                        <img src={priority.icon} alt="" className="mt-0.5 size-7" />
                        <span className="flex flex-col">
                          <span className={`text-lg leading-tight font-bold ${PRIORITY_TEXT[priority.value]}`}>{priority.label}</span>
                          <span className="text-sm text-placeholder">{priority.description}</span>
                        </span>
                      </span>
                    </div>
                  )}
                </div>
              </Section>

              <Section number={3} title="Location, Date/Time Observed & External Authorities Status">
                <div className="mt-4 flex flex-col gap-3 pl-1">
                  <Field icon={pinIcon} label="Purok / Street / Nearest Landmark" value={detail.location} iconClass="h-7 w-5" />
                  <Field icon={dateTimeIcon} label="Date & Time Observed" value={detail.observedAt} iconClass="size-6" />
                </div>
                <hr className="mt-4 border-ticket-rule" />
                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-review-muted">Authorities Notified (Police / 911 / BFP / CDRRMO):</p>
                  <span
                    className={`flex shrink-0 items-center gap-2 rounded-pill px-3 py-1.5 text-xs font-black shadow-raised ${
                      detail.authorities ? 'bg-status-resolved text-notified-ink' : 'bg-review-meta text-review-pill-ink'
                    }`}
                  >
                    <span className={`size-2.5 rounded-full ${detail.authorities ? 'bg-notified-dot' : 'bg-review-label'}`} />
                    {detail.authorities ?? 'NOT NOTIFIED'}
                  </span>
                </div>
                {detail.weatherSummary && (
                  <p className="mt-2.5 rounded-card bg-surface px-3 py-1.5 text-xs font-semibold text-primary">
                    Weather Linked: {detail.weatherSummary}
                  </p>
                )}
              </Section>

              <Section number={4} title="Incident Details, Hazard Tags & Full Description">
                {detail.hazards.length > 0 ? (
                  <ul className="mt-4 flex flex-wrap gap-2">
                    {detail.hazards.map((hazard) => (
                      <li
                        key={hazard}
                        className="rounded-search border border-hazard-line bg-hazard px-3 py-1.5 text-xs font-semibold text-hazard-ink shadow-raised"
                      >
                        + {hazard}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 text-xs font-medium text-review-caption">No specific hazard tags selected.</p>
                )}
                <p className="mt-3.5 rounded-search border border-review-box-border bg-notes px-4 py-3.5 text-sm leading-normal whitespace-pre-line text-black">
                  {detail.description}
                </p>
              </Section>

              <Section number={5} title="Photo / Video Evidence">
                {detail.evidence ? (
                  <>
                    <p className="mt-2 text-xs">
                      <span className="font-bold text-file-link">{detail.evidence.fileName}</span>
                      <span className="ml-2 font-medium text-file-meta">• {detail.evidence.meta}</span>
                    </p>
                    <div className="relative mt-3 h-48 overflow-hidden rounded-sheet bg-black/5">
                      {isVideo ? (
                        <video src={detail.evidence.image} controls className="size-full bg-black object-contain" />
                      ) : (
                        <img src={detail.evidence.image} alt={detail.evidence.fileName} className="size-full object-cover object-center" />
                      )}
                      <button
                        type="button"
                        onClick={() => setFullEvidenceOpen(true)}
                        className="m-btn-compact absolute right-2.5 bottom-2.5 cursor-pointer border border-inspect-border bg-ink/60 text-white shadow-raised hover:bg-ink/80"
                      >
                        <img src={magnifierIcon} alt="" className="h-4.5 w-4" />
                        Inspect Full Size
                      </button>
                    </div>
                  </>
                ) : (
                  <p className="mt-3 text-sm font-medium text-review-caption">No photo or video was attached to this report.</p>
                )}
              </Section>

              <Section number={6} title="SINAG Weather-Linked Dispatch Safety Assessment">
                <DispatchSafetyAssessment compact />
              </Section>

              <Section number={7} title="Dispatch & Review Activity History">
                <ol className="mt-4 flex flex-col pl-1">
                  {detail.activity.map((item, index) => {
                    const last = index === detail.activity.length - 1;
                    return (
                      <li key={item.time + item.text} className={`flex gap-3 ${last ? '' : 'min-h-17'}`}>
                        <span className="flex w-3.5 shrink-0 flex-col items-center pt-1">
                          <span className="size-3.5 rounded-full bg-timeline-dot" />
                          {!last && <span className="mt-1 w-0.5 flex-1 bg-timeline-line" />}
                        </span>
                        <div className="flex flex-col pb-3 text-sm leading-normal">
                          <span className="font-bold text-review-caption">{item.time}</span>
                          <span className="font-medium text-black">{item.text}</span>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </Section>
            </div>

            {readOnlyFooter ?? (
            <footer className="shrink-0 border-t border-black/25 bg-white px-4 pt-3 pb-4">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="flex flex-col gap-1.5">
                  <p className="text-inv-2xs font-extrabold text-decision-label">ADMIN DECISION / STATUS</p>
                  <div className="relative">
                    <button
                      type="button"
                      aria-haspopup="listbox"
                      aria-expanded={statusOpen}
                      onClick={() => setStatusOpen((isOpen) => !isOpen)}
                      className="flex h-11 w-full cursor-pointer items-center gap-2 rounded-search border border-decision-border bg-decision px-3 text-sm font-semibold text-black shadow-raised"
                    >
                      <span className={`size-3 shrink-0 rounded-full ${currentStatus.dot}`} />
                      <span className="truncate">{currentStatus.label}</span>
                      <img src={chevronIcon} alt="" className={`ml-auto h-2.5 w-4 transition ${statusOpen ? 'rotate-180' : ''}`} />
                    </button>
                    {statusOpen && (
                      <StatusMenu
                        value={status}
                        onSelect={(next) => {
                          setStatus(next);
                          setStatusOpen(false);
                        }}
                      />
                    )}
                  </div>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="mobile-review-unit" className="text-inv-2xs font-extrabold text-decision-label">
                    ASSIGNED RESPONSE UNIT
                  </label>
                  <select
                    id="mobile-review-unit"
                    value={responseUnit}
                    onChange={(event) => setResponseUnit(event.target.value)}
                    disabled={saving}
                    className="h-11 min-w-0 cursor-pointer rounded-search border border-decision-border bg-decision px-2.5 text-sm font-semibold text-black shadow-raised outline-none focus:ring-2 focus:ring-primary/40 disabled:opacity-60"
                  >
                    <option value="">Select Unit...</option>
                    {unitChoices.map((unit) => (
                      <option key={unit} value={unit}>
                        {unit}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="mt-2.5 flex items-center gap-2.5">
                <label htmlFor="mobile-review-officer" className="shrink-0 text-xs font-bold text-review-caption">
                  Officer In-Charge:
                </label>
                <input
                  id="mobile-review-officer"
                  type="text"
                  value={officerInCharge}
                  onChange={(event) => setOfficerInCharge(event.target.value)}
                  disabled={saving}
                  placeholder="Name shown on public tracker"
                  className="h-9 min-w-0 flex-1 rounded-search border border-remarks-border bg-white px-3 text-sm font-semibold text-navy shadow-raised outline-none placeholder:font-normal placeholder:text-placeholder focus:border-primary disabled:opacity-60"
                />
              </div>
              <div className="mt-2.5 flex items-center gap-2.5">
                <label htmlFor="mobile-review-remarks" className="shrink-0 text-xs font-bold text-review-caption">
                  Dispatch / Admin Remarks:
                </label>
                <input
                  id="mobile-review-remarks"
                  type="text"
                  value={remarks}
                  onChange={(event) => setRemarks(event.target.value)}
                  disabled={saving}
                  placeholder="Enter remarks..."
                  className="h-9 min-w-0 flex-1 rounded-search border border-remarks-border bg-white px-3 text-sm font-semibold text-navy shadow-raised outline-none placeholder:font-normal placeholder:text-placeholder focus:border-primary disabled:opacity-60"
                />
              </div>
              {saveError && (
                <p role="alert" className="mt-2 text-xs font-semibold text-exit">
                  {saveError}
                </p>
              )}
              <div className="mt-3.5 flex gap-2.5">
                <button
                  type="button"
                  onClick={close}
                  disabled={saving}
                  className="m-btn min-w-0 flex-1 basis-0 cursor-pointer border border-cancel-border bg-white text-review-caption hover:bg-notes disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleFinish}
                  disabled={saving}
                  className="m-btn min-w-0 flex-1 basis-0 cursor-pointer bg-finish text-white hover:brightness-125 disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Finish'}
                </button>
              </div>
            </footer>
            )}
            {fullEvidenceOpen && detail.evidence && (
              <div
                role="dialog"
                aria-modal="true"
                aria-label={detail.evidence.fileName}
                className="fixed inset-0 z-1000 flex items-center justify-center bg-black/75 p-4"
                onClick={() => setFullEvidenceOpen(false)}
              >
                <div
                  className="flex max-h-[85vh] max-w-full flex-col gap-2 rounded-sheet bg-white p-4 shadow-modal"
                  onClick={(event) => event.stopPropagation()}
                >
                  <div className="flex items-center justify-between gap-4">
                    <span className="truncate text-sm font-bold text-navy">{detail.evidence.fileName}</span>
                    <button
                      type="button"
                      onClick={() => setFullEvidenceOpen(false)}
                      className="m-btn-compact cursor-pointer border border-outline text-navy"
                    >
                      Close
                    </button>
                  </div>
                  {isVideo ? (
                    <video src={detail.evidence.image} controls className="max-h-[70vh] rounded-card bg-black" />
                  ) : (
                    <img src={detail.evidence.image} alt={detail.evidence.fileName} className="max-h-[70vh] rounded-card object-contain" />
                  )}
                </div>
              </div>
            )}
          </div>
        );
      }}
    </MobileBottomSheet>
  );
}
