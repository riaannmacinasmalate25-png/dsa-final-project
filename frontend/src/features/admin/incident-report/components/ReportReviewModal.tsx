import type { ReactNode } from 'react';
import clockIcon from '../../../../assets/admin/incident-report/clock-dot.svg';
import locationIcon from '../../../../assets/admin/incident-report/location.svg';
import mobileIcon from '../../../../assets/admin/incident-report/mobile.svg';
import profileCardIcon from '../../../../assets/admin/incident-report/profile-card.svg';
import userProfileIcon from '../../../../assets/admin/incident-report/user-profile.svg';
import { ExitTab } from '../../../../components/ExitTab';
import { Modal } from '../../../../components/Modal';
import type { IncidentReportDetail } from '../../../../data/admin/incidentReports';
import type { IncidentTicket } from '../../../../types/dashboard';
import { TicketCategoryChip } from '../../../incident-report/track/TicketCategoryChip';
import { TicketPriorityBadge } from '../../../incident-report/track/TicketPriorityBadge';
import { TicketStatusPill } from '../../../incident-report/track/TicketStatusPill';
import { ActivityTimeline } from './ActivityTimeline';
import { AuthoritiesPill } from './AuthoritiesPill';
import { CategoryBox } from './CategoryBox';
import { DispatchSafetyAssessment } from './DispatchSafetyAssessment';
import { EvidencePhoto } from './EvidencePhoto';
import { HazardChip } from './HazardChip';
import { MetaPill } from './MetaPill';
import { PriorityBox } from './PriorityBox';
import { ReporterField } from './ReporterField';
import { ReviewDecisionFooter, type ReviewDecisionValues } from './ReviewDecisionFooter';
import { ReviewSection } from './ReviewSection';

interface ReportReviewModalProps {
  ticket: IncidentTicket;
  detail: IncidentReportDetail;
  responseUnitOptions?: readonly string[];
  saving?: boolean;
  saveError?: string | null;
  onFinish?: (values: ReviewDecisionValues) => Promise<void> | void;
  onClose: () => void;
  /** Replaces the editable decision footer (the Mayor view passes a read-only one). */
  footer?: ReactNode;
}

const TITLE_ID = 'report-review-title';
const CATEGORY_LABEL: Record<IncidentReportDetail['category'], string> = {
  fire: 'Fire',
  crime: 'Crime',
  medical: 'Medical',
  rescue: 'Rescue',
  utility: 'Utility',
  other: 'Other',
};

/** Icon slot before a reporter / location caption. */
function FieldIcon({ src, className }: { src: string; className: string }) {
  return (
    <span className="flex size-11.25 shrink-0 items-center justify-center">
      <img src={src} alt="" className={className} />
    </span>
  );
}

/** The profile-card icon's art sits 71px into a 113px-wide export (Figma 2263:14417), so it is cropped here. */
function ProfileCardIcon() {
  return (
    <span className="flex size-11.25 shrink-0 items-center justify-end overflow-hidden">
      <img src={profileCardIcon} alt="" className="h-11.25 w-28.25 max-w-none shrink-0" />
    </span>
  );
}

/** View Report panel (Figma 2263:14422): the whole report in one scrollable panel over the ticket list. */
export function ReportReviewModal({
  ticket,
  detail,
  responseUnitOptions,
  saving = false,
  saveError = null,
  onFinish = () => {},
  onClose,
  footer,
}: ReportReviewModalProps) {
  const categoryLabel = CATEGORY_LABEL[detail.category];

  return (
    <Modal onClose={onClose} labelledBy={TITLE_ID} tinted>
      <div className="relative">
        <ExitTab onExit={onClose} className="absolute top-11.25 left-full" />
        <div className="scroll-rounded flex h-review-h w-review flex-col overflow-y-auto rounded-review bg-card">
          <header className="flex shrink-0 items-center gap-2.5 px-14.5 pt-10 pb-7.75">
            <h2 id={TITLE_ID} className="mr-1.5 font-heading text-display text-ink-soft tabular-nums">
              {ticket.id}
            </h2>
            <TicketPriorityBadge priority={ticket.priority} />
            <TicketCategoryChip label={categoryLabel} size="review" />
            <TicketStatusPill status={ticket.status} />
          </header>
          <hr className="shrink-0 border-black/25" />

          <div className="flex flex-col gap-6.5 px-14.5 pt-8.25 pb-12">
            <ReviewSection
              number={1}
              title="Reporter Information & Submission Metadata"
              aside={<MetaPill className="text-review-meta-ink">Submitted: {detail.submittedAt}</MetaPill>}
            >
              <div className="grid grid-cols-[226px_204px_131px_382px_1fr] items-center pl-3">
                <ReporterField
                  icon={<FieldIcon src={userProfileIcon} className="size-9.5" />}
                  label="First Name"
                  value={detail.reporter.firstName || detail.reporter.name}
                />
                <ReporterField label="Middle Name" value={detail.reporter.middleName} />
                <ReporterField label="Last Name" value={detail.reporter.lastName} />
                <ReporterField icon={<ProfileCardIcon />} label="Affiliation / Role" value={detail.reporter.role} className="pl-16" />
                <ReporterField icon={<FieldIcon src={mobileIcon} className="size-11.25" />} label="Mobile Number" value={detail.reporter.mobile} />
              </div>
              <div className="flex flex-col gap-2 px-1.5">
                <hr className="border-ticket-rule" />
                <div className="flex items-center gap-4">
                  <p className="text-label font-medium text-review-muted">Public Log Privacy Preference:</p>
                  <MetaPill className="text-subtitle text-review-pill-ink">{detail.privacy}</MetaPill>
                </div>
              </div>
              {detail.subCategory && (
                <p className="mt-3 ml-8.25 text-base font-bold text-primary">
                  Specific Incident (Sub-Category): <span className="text-ink-soft">{detail.subCategory}</span>
                </p>
              )}
            </ReviewSection>

            <ReviewSection
              number={2}
              title="Incident Classification & Automatic Priority Assessment"
              aside={<MetaPill className="text-subtitle text-review-meta-ink">Rule-Based Triage Matrix</MetaPill>}
            >
              <div className="grid grid-cols-3 gap-1.5">
                <CategoryBox label={categoryLabel} subCategory={detail.subCategory} />
                <PriorityBox priority={ticket.priority} sla={detail.sla} />
                <div className="flex h-37 flex-col items-center justify-center gap-2 rounded-pill border border-ticket-control-border bg-white px-3 text-center">
                  <span className="text-body font-bold text-ink-soft">PRIORITY BASIS CRITERIA</span>
                  <span className="text-body text-ink-soft">{detail.priorityBasis || 'No triage basis recorded for this report.'}</span>
                </div>
              </div>
              {detail.weatherSummary && (
                <div className="mt-3 flex items-center pl-8">
                  <p className="w-150.25 text-base font-semibold text-review-muted">Weather Linked (Live Tracking):</p>
                  <MetaPill className="text-primary">{detail.weatherSummary}</MetaPill>
                </div>
              )}
            </ReviewSection>

            <ReviewSection number={3} title="Location, Date / Time Observed & External Authorities Status">
              <div className="grid grid-cols-[389px_334px_1fr] items-center pl-2.5">
                <ReporterField
                  icon={<FieldIcon src={locationIcon} className="h-7.75 w-4.5" />}
                  label="Purok / Zone"
                  value={detail.purok}
                />
                <ReporterField label="Nearest Landmark / Street" value={detail.landmark} />
                <ReporterField icon={<FieldIcon src={clockIcon} className="size-8" />} label="Date & Time Observed" value={detail.observedAt} />
              </div>
              <div className="flex flex-col gap-3.5 px-3.25">
                <hr className="border-ticket-rule" />
                <div className="flex items-center justify-between">
                  <p className="text-label font-medium text-review-muted">Authorities Notified (Police / 911 / BFP / CDRRMO):</p>
                  <AuthoritiesPill label={detail.authorities} />
                </div>
              </div>
            </ReviewSection>

            <ReviewSection
              number={4}
              title="Incident Details, Hazard Tags & Full Description"
              aside={<MetaPill className="text-subtitle text-review-meta-ink">Matched to: {categoryLabel.toUpperCase()}</MetaPill>}
            >
              <div className="flex flex-col gap-6.5 px-5.25">
                {detail.hazards.length > 0 ? (
                  <ul className="flex flex-wrap gap-1.5">
                    {detail.hazards.map((hazard) => (
                      <li key={hazard}>
                        <HazardChip label={hazard} />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-body font-medium text-review-caption">No specific hazard tags selected.</p>
                )}
                <p className="min-h-31 rounded-search border border-review-text-box bg-ticket-control px-5.75 py-6 text-card-title font-normal whitespace-pre-line text-black">
                  {detail.description}
                </p>
              </div>
            </ReviewSection>

            <ReviewSection
              number={5}
              title="Photo / Video Evidence"
              aside={
                detail.evidence && (
                  <p className="text-body">
                    <span className="font-bold text-file-link">{detail.evidence.fileName}</span>
                    <span className="ml-4 font-medium text-file-meta">• {detail.evidence.meta}</span>
                  </p>
                )
              }
            >
              {detail.evidence ? (
                <EvidencePhoto evidence={detail.evidence} />
              ) : (
                <p className="text-card-title font-medium text-review-caption">No photo or video was attached to this report.</p>
              )}
            </ReviewSection>

            <ReviewSection number={6} title="SINAG Weather-Linked Dispatch Safety Assessment">
              <DispatchSafetyAssessment />
            </ReviewSection>

            <ReviewSection number={7} title="Dispatch & Review Activity History">
              <div className="pl-5">
                <ActivityTimeline items={detail.activity} />
              </div>
            </ReviewSection>
          </div>

          {footer ?? (
            <ReviewDecisionFooter
              key={`${ticket.id}-${detail.decision}-${detail.responseUnit}-${detail.remarks}-${detail.responderName}-${detail.officerInCharge}`}
              decision={detail.decision}
              responseUnit={detail.responseUnit}
              responderName={detail.responderName}
              responderContact={detail.responderContact}
              officerInCharge={detail.officerInCharge}
              responseUnitOptions={responseUnitOptions}
              remarks={detail.remarks}
              saving={saving}
              error={saveError}
              onFinish={onFinish}
              onClose={onClose}
            />
          )}
        </div>
      </div>
    </Modal>
  );
}
