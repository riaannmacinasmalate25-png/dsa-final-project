import { useState, type ReactNode } from 'react';
import affiliationIcon from '../../../assets/admin/incident-report/affiliation-card.svg';
import chevronIcon from '../../../assets/admin/incident-report/chevron-down.svg';
import clockIcon from '../../../assets/admin/incident-report/clock-dot.svg';
import locationIcon from '../../../assets/admin/incident-report/location.svg';
import magnifierIcon from '../../../assets/admin/incident-report/magnifier-plus.svg';
import mobileIcon from '../../../assets/admin/incident-report/mobile.svg';
import userProfileIcon from '../../../assets/admin/incident-report/user-profile.svg';
import { Modal } from '../../../components/Modal';
import {
  DECISION_OPTIONS,
  RESPONSE_UNIT_OPTIONS,
  REVIEW_STATUS_LABELS,
  type IncidentReportDetail,
  type ReviewStatus,
} from '../../../data/admin/incidentReports';
import { DispatchSafetyAssessment } from '../../../features/admin/incident-report/components/DispatchSafetyAssessment';
import type { ReviewDecisionValues } from '../../../features/admin/incident-report/components/ReviewDecisionFooter';
import { TICKET_PRIORITY_TONES, TICKET_STATUS_META } from '../../../features/incident-report/track/ticketTones';
import type { IncidentTicket, TicketPriority } from '../../../types/dashboard';
import { CloseIcon } from '../../components/CloseIcon';

interface MobileReportReviewPopupProps {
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

const CATEGORY_LABEL: Record<IncidentReportDetail['category'], string> = {
  fire: 'Fire',
  crime: 'Crime',
  medical: 'Medical',
  rescue: 'Rescue',
  utility: 'Utility',
  other: 'Other',
};

/** "CRITICAL (Priority 1)" box tones (same scale as the desktop PriorityBox). */
const PRIORITY_BOX: Record<TicketPriority, { label: string; text: string; border: string }> = {
  critical: { label: 'CRITICAL (Priority 1)', text: 'text-priority-critical', border: 'border-priority-critical' },
  high: { label: 'HIGH (Priority 2)', text: 'text-warning', border: 'border-warning' },
  medium: { label: 'MEDIUM (Priority 3)', text: 'text-ticket-medium', border: 'border-ticket-medium' },
  low: { label: 'LOW (Priority 4)', text: 'text-ticket-low', border: 'border-ticket-low' },
};

const INPUT =
  'h-12 w-full min-w-0 rounded-request border border-field-border bg-white px-4 text-ticket-reporter m-type-input outline-none placeholder:text-input-placeholder focus:border-primary disabled:opacity-60';

function Section({ number, title, aside, children }: { number: number; title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col rounded-sheet border border-ticket-control-border bg-ticket-control px-3.5 pt-4 pb-5">
      <header className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1.5">
        <h3 className="min-w-0 flex-1 basis-40 font-extrabold text-review-heading m-type-section-header">
          {number}. {title}
        </h3>
        {aside}
      </header>
      {children}
    </section>
  );
}

/** Grey pill for metadata such as "Submitted: Today, 08:56 PM" or "Rule-Based Triage Matrix". */
function MetaPill({ children }: { children: ReactNode }) {
  return <span className="shrink-0 rounded-pill bg-review-meta px-2.5 py-0.5 font-bold text-review-meta-ink m-type-pill">{children}</span>;
}

/** Icon slot in front of a reporter / location field. Empty slots keep the captions lined up. */
function FieldIcon({ src, className }: { src?: string; className?: string }) {
  return <span className="flex size-11.25 shrink-0 items-center justify-center">{src && <img src={src} alt="" className={className} />}</span>;
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-col">
      <span className="font-bold text-review-heading uppercase m-type-label">{label}</span>
      <span className="font-bold break-words text-ticket-reporter m-type-body">{value || '—'}</span>
    </div>
  );
}

function FieldLabel({ htmlFor, children, optional = false }: { htmlFor: string; children: string; optional?: boolean }) {
  return (
    <label htmlFor={htmlFor} className="flex items-baseline gap-1.5 font-bold text-finish m-type-body">
      {children}
      {optional && <span className="font-medium text-placeholder m-type-row-title">(Optional)</span>}
    </label>
  );
}

/** Native select with the View Report chevron, so phones use their own picker. */
function SelectField<T extends string>({
  id,
  label,
  value,
  options,
  placeholder,
  disabled,
  onChange,
}: {
  id: string;
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  placeholder?: string;
  disabled: boolean;
  onChange: (value: T) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-extrabold text-decision-label m-type-section-header">
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value as T)}
          disabled={disabled}
          className="h-12 w-full cursor-pointer appearance-none truncate rounded-request border border-field-border bg-white pr-11 pl-4 font-bold text-ticket-reporter m-type-input outline-none focus:border-primary disabled:opacity-60"
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <img src={chevronIcon} alt="" className="pointer-events-none absolute top-1/2 right-4 h-2.5 w-4 -translate-y-1/2" />
      </div>
    </div>
  );
}

/**
 * View Report on mobile (Figma 2652:24715): the whole report in a rounded popup over the ticket
 * list, with Admin Decision / Status, Assigned Response Unit, responder and remarks saved on Finish.
 */
export function MobileReportReviewPopup({
  ticket,
  detail,
  responseUnitOptions = RESPONSE_UNIT_OPTIONS,
  saving = false,
  saveError = null,
  onFinish,
  onClose,
  readOnlyFooter,
}: MobileReportReviewPopupProps) {
  const categoryLabel = CATEGORY_LABEL[detail.category] ?? ticket.category;
  const priorityBadge = TICKET_PRIORITY_TONES[ticket.priority] ?? TICKET_PRIORITY_TONES.medium;
  const priorityBox = PRIORITY_BOX[ticket.priority] ?? PRIORITY_BOX.medium;
  const statusPill = TICKET_STATUS_META[ticket.status] ?? TICKET_STATUS_META.pending;

  const [status, setStatus] = useState<ReviewStatus>(detail.decision);
  const [responseUnit, setResponseUnit] = useState(detail.responseUnit);
  const [responderName, setResponderName] = useState(detail.responderName || detail.officerInCharge);
  const [responderContact, setResponderContact] = useState(detail.responderContact);
  const [remarks, setRemarks] = useState(detail.remarks);
  const [fullEvidenceOpen, setFullEvidenceOpen] = useState(false);

  // An older ticket may hold a status or unit the menus no longer offer; keep it selectable.
  const decisionChoices = [...(DECISION_OPTIONS.includes(status) ? [] : [status]), ...DECISION_OPTIONS].map((value) => ({
    value,
    label: REVIEW_STATUS_LABELS[value],
  }));
  const unitChoices = [...(responseUnit && !responseUnitOptions.includes(responseUnit) ? [responseUnit] : []), ...responseUnitOptions].map(
    (value) => ({ value, label: value }),
  );
  const isVideo = Boolean(
    detail.evidence &&
      (detail.evidence.contentType?.startsWith('video/') || /\.(mp4|mov|webm)$/i.test(detail.evidence.fileName)),
  );

  const handleFinish = () => {
    if (saving || !onFinish) return;
    void onFinish({
      decision: status,
      responseUnit,
      responderName,
      responderContact,
      officerInCharge: responderName || detail.officerInCharge,
      remarks,
    });
  };

  return (
    <div className="fixed inset-0 z-1000">
      <Modal onClose={onClose} labelledBy={TITLE_ID} contained closeOnBackdrop>
        {(close) => (
          <section className="relative mx-2.5 flex max-h-[calc(100dvh-24px)] w-[calc(100vw-20px)] max-w-md flex-col overflow-y-auto rounded-sheet bg-ticket-control shadow-raised">
            <header className="relative px-4 pt-5 pb-4">
              <p className="font-black text-review-label m-type-section-header">Report Review</p>
              <h2 id={TITLE_ID} className="font-black text-ink-soft m-type-kpi-value">
                {ticket.id}
              </h2>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span
                  className={`flex h-8 items-center rounded-card border bg-ticket-badge px-2.5 font-heading font-black whitespace-nowrap shadow-raised m-type-row-title ${priorityBadge.tone}`}
                >
                  {priorityBadge.label}
                </span>
                <span className="flex h-8 items-center rounded-search border border-ink-soft bg-ticket-control px-3.5 font-medium text-ticket-ink m-type-row-title">
                  {categoryLabel}
                </span>
                <span className={`flex h-8 items-center gap-1.5 rounded-pill px-3 font-medium whitespace-nowrap m-type-row-title ${statusPill.pill}`}>
                  <span className={`size-2.5 shrink-0 rounded-full ${statusPill.dot}`} />
                  {statusPill.label}
                </span>
              </div>
              <button
                type="button"
                onClick={close}
                aria-label="Close report"
                className="m-btn-icon absolute top-3 right-3 cursor-pointer bg-ink/5 hover:bg-ink/10"
              >
                <CloseIcon tone="dark" />
              </button>
            </header>
            <hr className="mx-2.5 border-black/25" />

            <div className="flex flex-col gap-6 px-2.5 pt-4 pb-5">
              <Section
                number={1}
                title="Reporter Information & Submission Metadata"
                aside={<MetaPill>Submitted: {detail.submittedAt}</MetaPill>}
              >
                <div className="mt-4 flex flex-col gap-4">
                  <div className="flex items-start gap-3">
                    <FieldIcon src={userProfileIcon} className="size-9.5" />
                    <div className="grid min-w-0 flex-1 grid-cols-2 gap-x-3 gap-y-2.5">
                      <Field label="First Name" value={detail.reporter.firstName || detail.reporter.name} />
                      <Field label="Middle Name" value={detail.reporter.middleName} />
                      <Field label="Last Name" value={detail.reporter.lastName} />
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <FieldIcon src={affiliationIcon} className="h-8 w-7" />
                    <Field label="Affiliation / Role" value={detail.reporter.role} />
                  </div>
                  <div className="flex items-center gap-3">
                    <FieldIcon src={mobileIcon} className="size-11.25" />
                    <Field label="Mobile Number" value={detail.reporter.mobile} />
                  </div>
                </div>
                <hr className="mt-4 border-ticket-rule" />
                <div className="mt-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                  <p className="font-medium text-review-muted m-type-caption">Public Log Privacy Preference:</p>
                  <span className="rounded-pill bg-review-meta px-2.5 py-0.5 font-bold text-review-pill-ink m-type-pill">{detail.privacy}</span>
                </div>
              </Section>

              <Section
                number={2}
                title="Incident Classification & Priority Assessment"
                aside={<MetaPill>Rule-Based Triage Matrix</MetaPill>}
              >
                <div className="mt-4 flex flex-col gap-3 px-1.5">
                  <div className="flex flex-col items-center gap-0.5 rounded-pill border border-ticket-control-border bg-ticket-badge px-3 py-3 text-center">
                    <span className="font-heading font-bold text-ink-soft m-type-row-title">INCIDENT CATEGORY &amp; SUB-CATEGORY</span>
                    <span className="font-black text-navy m-type-page-title">{categoryLabel}</span>
                    {detail.subCategory && <span className="font-bold text-ink-soft m-type-subtitle">{detail.subCategory}</span>}
                  </div>
                  <div className={`flex flex-col items-center gap-0.5 rounded-pill border bg-ticket-badge px-3 py-3 text-center ${priorityBox.border}`}>
                    <span className="font-heading font-bold text-ink-soft m-type-row-title">AUTO-ASSIGNED PRIORITY LEVEL</span>
                    <span className={`font-black m-type-kpi-value ${priorityBox.text}`}>{priorityBox.label}</span>
                    {detail.sla && <span className="text-ink-soft m-type-row-title font-normal">{detail.sla}</span>}
                  </div>
                  <div className="flex flex-col items-center gap-1 rounded-pill border border-ticket-control-border bg-white px-4 py-3 text-center">
                    <span className="text-ink-soft m-type-card-title">PRIORITY BASIS CRITERIA</span>
                    <span className="text-ink-soft m-type-row-title font-normal">
                      {detail.priorityBasis || 'No triage basis recorded for this report.'}
                    </span>
                  </div>
                </div>
              </Section>

              <Section number={3} title="Location, Date/Time Observed & External Authorities Status">
                <div className="mt-4 flex flex-col gap-3.5">
                  <div className="flex items-center gap-3">
                    <FieldIcon src={locationIcon} className="h-7.75 w-4.5" />
                    <Field label="Purok / Zone" value={detail.purok} />
                  </div>
                  <div className="flex items-center gap-3">
                    <FieldIcon src={locationIcon} className="h-7.75 w-4.5" />
                    <Field label="Nearest Landmark / Street" value={detail.landmark} />
                  </div>
                  <div className="flex items-center gap-3">
                    <FieldIcon src={clockIcon} className="size-8" />
                    <Field label="Date & Time Observed" value={detail.observedAt} />
                  </div>
                </div>
                <hr className="mt-4 border-ticket-rule" />
                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <p className="font-medium text-review-muted m-type-caption">Authorities Notified (Police / 911 / BFP / CDRRMO):</p>
                  <span
                    className={`flex shrink-0 items-center gap-1.5 rounded-pill px-3 py-1.5 font-heading font-black whitespace-nowrap shadow-raised m-type-pill ${
                      detail.authorities ? 'bg-status-resolved text-notified-ink' : 'bg-review-meta text-review-pill-ink'
                    }`}
                  >
                    <span className={`size-2.5 rounded-full ${detail.authorities ? 'bg-notified-dot' : 'bg-review-label'}`} />
                    {detail.authorities ?? 'NOT NOTIFIED'}
                  </span>
                </div>
              </Section>

              <Section
                number={4}
                title="Incident Details, Hazard Tags & Full Description"
                aside={<MetaPill>Matched to: {categoryLabel.toUpperCase()}</MetaPill>}
              >
                {detail.hazards.length > 0 ? (
                  <ul className="mt-3.5 flex flex-wrap gap-2">
                    {detail.hazards.map((hazard) => (
                      <li
                        key={hazard}
                        className="rounded-search border border-hazard-line bg-hazard px-3.5 py-1.5 font-medium text-hazard-ink m-type-pill"
                      >
                        + {hazard}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 font-medium text-review-caption m-type-caption">No specific hazard tags selected.</p>
                )}
                <p className="mt-4 min-h-31 rounded-search border border-review-text-box bg-ticket-control px-4 py-4 whitespace-pre-line text-black m-type-subtitle">
                  {detail.description}
                </p>
              </Section>

              <Section number={5} title="Photo / Video Evidence">
                {detail.evidence ? (
                  <>
                    <p className="mt-3 flex flex-wrap items-baseline gap-x-2 pl-4 m-type-caption">
                      <span className="font-bold break-all text-file-link">{detail.evidence.fileName}</span>
                      <span className="font-medium text-file-meta">• {detail.evidence.meta}</span>
                    </p>
                    <div className="relative mt-2 aspect-624/378 overflow-hidden rounded-[12px] bg-black/5">
                      {isVideo ? (
                        <video src={detail.evidence.image} controls className="size-full bg-black object-contain" />
                      ) : (
                        <img src={detail.evidence.image} alt={detail.evidence.fileName} className="size-full object-cover" />
                      )}
                      <button
                        type="button"
                        onClick={() => setFullEvidenceOpen(true)}
                        className="m-btn-compact absolute right-2.5 bottom-2.5 cursor-pointer rounded-search border border-inspect-border bg-card/20 font-bold text-white shadow-raised backdrop-blur-sm hover:bg-card/35"
                      >
                        <img src={magnifierIcon} alt="" className="h-4.5 w-4 brightness-0 invert" />
                        Inspect Full Size
                      </button>
                    </div>
                  </>
                ) : (
                  <p className="mt-3 font-medium text-review-caption m-type-subtitle">No photo or video was attached to this report.</p>
                )}
              </Section>

              <Section number={6} title="SINAG Weather-Linked Dispatch Safety Assessment">
                <DispatchSafetyAssessment compact />
              </Section>

              <Section number={7} title="Dispatch & Review Activity History">
                <ol className="mt-4 flex flex-col gap-3.5 pl-4">
                  {detail.activity.map((item) => (
                    <li key={item.time + item.text} className="flex flex-col gap-1">
                      <span className="font-bold text-review-heading tabular-nums m-type-caption">{item.time}</span>
                      <span className="font-medium text-black m-type-label">{item.text}</span>
                    </li>
                  ))}
                </ol>
              </Section>
            </div>

            {readOnlyFooter ?? (
            <footer className="flex flex-col gap-3 border-t border-black/25 px-4 pt-4 pb-5">
              <SelectField
                id="mobile-review-decision"
                label="Admin Decision / Status"
                value={status}
                options={decisionChoices}
                disabled={saving}
                onChange={setStatus}
              />
              <SelectField
                id="mobile-review-unit"
                label="Assigned Response Unit"
                value={responseUnit}
                options={unitChoices}
                placeholder="Select a response unit"
                disabled={saving}
                onChange={setResponseUnit}
              />
              <div className="flex flex-col gap-1.5">
                <FieldLabel htmlFor="mobile-review-responder" optional>
                  Dispatched Responder
                </FieldLabel>
                <input
                  id="mobile-review-responder"
                  type="text"
                  value={responderName}
                  onChange={(event) => setResponderName(event.target.value)}
                  disabled={saving}
                  placeholder="e.g. Rico N. Mendoza"
                  className={INPUT}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <FieldLabel htmlFor="mobile-review-contact" optional>
                  Responder Contact Info
                </FieldLabel>
                <input
                  id="mobile-review-contact"
                  type="tel"
                  value={responderContact}
                  onChange={(event) => setResponderContact(event.target.value)}
                  disabled={saving}
                  placeholder="e.g. 0918-442-8810"
                  className={INPUT}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <FieldLabel htmlFor="mobile-review-remarks">Dispatch / Admin Remarks</FieldLabel>
                <input
                  id="mobile-review-remarks"
                  type="text"
                  value={remarks}
                  onChange={(event) => setRemarks(event.target.value)}
                  disabled={saving}
                  placeholder="e.g. 4 mins away"
                  className={INPUT}
                />
              </div>
              {saveError && (
                <p role="alert" className="font-semibold text-exit m-type-caption">
                  {saveError}
                </p>
              )}
              <div className="mt-2 flex gap-3">
                <button
                  type="button"
                  onClick={close}
                  disabled={saving}
                  className="m-btn flex-1 basis-0 cursor-pointer border border-cancel-border bg-white font-bold text-review-caption hover:bg-notes disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleFinish}
                  disabled={saving}
                  className="m-btn flex-1 basis-0 cursor-pointer bg-finish font-bold text-white hover:brightness-125 disabled:opacity-60"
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
                    <span className="truncate font-bold text-navy m-type-row-title">{detail.evidence.fileName}</span>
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
          </section>
        )}
      </Modal>
    </div>
  );
}
