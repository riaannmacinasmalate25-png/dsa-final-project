import { REVIEW_STATUS_LABELS, type IncidentReportDetail } from '../../../../data/admin/incidentReports';

interface MayorDecisionFooterProps {
  detail: IncidentReportDetail;
  onDownload: () => void;
}

/** Same box as the admin footer's fields (Figma 2263:14422), but plain text: nothing to pick or type. */
const VALUE =
  'flex h-14.25 w-full items-center truncate rounded-request border border-field-border bg-notes px-5 text-ticket-reporter';
const EMPTY = 'font-normal text-input-placeholder';

function StaticField({ label, value, empty, large = false, optional = false }: {
  label: string;
  value: string;
  empty: string;
  large?: boolean;
  optional?: boolean;
}) {
  const text = value.trim();
  return (
    <div className={`flex flex-col ${large ? 'gap-2' : 'gap-1.5'}`}>
      {large ? (
        <span className="font-heading text-body font-bold text-review-heading uppercase">{label}</span>
      ) : (
        <span className="flex items-baseline gap-1 text-body font-bold text-finish">
          {label}
          {optional && <span className="text-subtitle font-medium text-placeholder">(Optional)</span>}
        </span>
      )}
      <p className={`${VALUE} ${large ? 'pl-6.75 text-card-title' : 'text-body'} ${text ? '' : EMPTY}`}>{text || empty}</p>
    </div>
  );
}

/**
 * Mayor's view of the decision footer: Admin Decision / Status, Assigned Response Unit, Dispatched Responder,
 * Responder Contact Info and Dispatch / Admin Remarks as saved in the admin Incident Report, read-only,
 * with one full-width Download Report button in place of Cancel and Finish.
 */
export function MayorDecisionFooter({ detail, onDownload }: MayorDecisionFooterProps) {
  return (
    <div className="flex flex-col gap-5 border-t border-black/25 bg-white px-14.75 pt-7.75 pb-5">
      <div className="grid grid-cols-[582fr_612fr] gap-3.5">
        <StaticField large label="Admin Decision / Status" value={REVIEW_STATUS_LABELS[detail.decision]} empty="Not reviewed yet" />
        <StaticField large label="Assigned Response Unit" value={detail.responseUnit} empty="No response unit assigned" />
      </div>
      <div className="grid grid-cols-3 gap-7">
        <StaticField optional label="Dispatched Responder" value={detail.responderName} empty="None recorded" />
        <StaticField optional label="Responder Contact Info" value={detail.responderContact} empty="None recorded" />
        <StaticField label="Dispatch / Admin Remarks" value={detail.remarks} empty="No remarks" />
      </div>
      {/* One full-width button: the Exit tab on the panel closes it. */}
      <button
        type="button"
        onClick={onDownload}
        className="mt-1.5 h-17 w-full cursor-pointer rounded-search bg-finish text-card-title font-bold text-white hover:brightness-125"
      >
        Download Report
      </button>
    </div>
  );
}
