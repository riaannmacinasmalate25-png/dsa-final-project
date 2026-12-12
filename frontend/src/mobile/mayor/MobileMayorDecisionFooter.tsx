import { REVIEW_STATUS_LABELS, type IncidentReportDetail } from '../../data/admin/incidentReports';
import { downloadIncidentReportPdf } from '../../features/mayor/incident-report/reportPdf';
import type { IncidentTicket } from '../../types/dashboard';

interface MobileMayorDecisionFooterProps {
  ticket: IncidentTicket;
  detail: IncidentReportDetail;
}

function StaticField({ label, value, empty }: { label: string; value: string; empty: string }) {
  const text = value.trim();
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <dt className="text-inv-2xs font-extrabold text-decision-label uppercase">{label}</dt>
      <dd
        className={`flex min-h-11 items-center rounded-search border border-decision-border bg-notes px-3 m-type-row-title ${
          text ? 'font-semibold text-navy' : 'font-normal text-placeholder'
        }`}
      >
        {text || empty}
      </dd>
    </div>
  );
}

/**
 * Mayor's footer on the mobile View Report sheet: the admin's saved decision, response unit, responder,
 * contact and remarks as plain text (nothing to pick or type), then Download Report (the same PDF as desktop).
 */
export function MobileMayorDecisionFooter({ ticket, detail }: MobileMayorDecisionFooterProps) {
  return (
    <footer className="max-h-[45dvh] shrink-0 overflow-y-auto border-t border-black/25 bg-white px-4 pt-3 pb-4">
      <dl className="grid grid-cols-2 gap-2.5">
        <StaticField label="Admin decision / status" value={REVIEW_STATUS_LABELS[detail.decision]} empty="Not reviewed yet" />
        <StaticField label="Assigned response unit" value={detail.responseUnit} empty="None assigned" />
        <StaticField label="Dispatched responder" value={detail.responderName} empty="None recorded" />
        <StaticField label="Responder contact" value={detail.responderContact} empty="None recorded" />
        <div className="col-span-2">
          <StaticField label="Dispatch / admin remarks" value={detail.remarks} empty="No remarks" />
        </div>
      </dl>
      <button
        type="button"
        onClick={() => downloadIncidentReportPdf(ticket, detail)}
        className="m-btn mt-3.5 w-full cursor-pointer bg-finish text-white hover:brightness-125"
      >
        Download Report
      </button>
    </footer>
  );
}
