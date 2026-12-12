import { REVIEW_STATUS_LABELS, type IncidentReportDetail } from '../../../data/admin/incidentReports';
import { buildTextPdf, downloadBlob, type PdfBlock } from '../../../lib/textPdf';
import type { IncidentTicket } from '../../../types/dashboard';

const or = (value: string | null | undefined, empty = '—') => value?.trim() || empty;

function heading(text: string): PdfBlock {
  return { text, size: 13, bold: true, spaceBefore: 14 };
}

function field(label: string, value: string | null | undefined, empty?: string): PdfBlock {
  return { text: `${label}: ${or(value, empty)}`, spaceBefore: 3 };
}

/** Every section of the View Report panel, plus the admin's decision, as PDF blocks. */
function reportBlocks(ticket: IncidentTicket, detail: IncidentReportDetail): PdfBlock[] {
  const reporter = [detail.reporter.firstName, detail.reporter.middleName, detail.reporter.lastName].filter(Boolean).join(' ');
  return [
    { text: `Incident Report ${ticket.id}`, size: 20, bold: true },
    { text: 'Barangay 1, Bacacay BDRRMC · SINAG Mayor\'s Command Center', size: 10, spaceBefore: 2 },
    { text: `Priority: ${ticket.priority.toUpperCase()}   ·   Category: ${ticket.category}   ·   Submitted: ${detail.submittedAt}`, size: 10, spaceBefore: 6 },

    heading('1. Reporter Information'),
    field('Name', reporter || detail.reporter.name),
    field('Affiliation / Role', detail.reporter.role),
    field('Mobile Number', detail.reporter.mobile),
    field('Public Log Privacy Preference', detail.privacy),

    heading('2. Classification & Priority'),
    field('Sub-category', detail.subCategory),
    field('Response target', detail.sla.replace(/^SLA:\s*/, '')),
    field('Priority basis', detail.priorityBasis),

    heading('3. Location, Time & Authorities'),
    field('Purok / Zone', detail.purok),
    field('Nearest Landmark / Street', detail.landmark),
    field('Date & Time Observed', detail.observedAt),
    field('Authorities Notified', detail.authorities, 'Not notified'),

    heading('4. Incident Details'),
    field('Hazard tags', detail.hazards.join(', '), 'None selected'),
    { text: or(detail.description), spaceBefore: 4 },

    heading('5. Evidence'),
    field('Attachment', detail.evidence ? `${detail.evidence.fileName} (${detail.evidence.meta})` : null, 'None attached'),

    heading('6. Admin Decision & Dispatch'),
    field('Admin Decision / Status', REVIEW_STATUS_LABELS[detail.decision]),
    field('Assigned Response Unit', detail.responseUnit, 'Not assigned'),
    field('Dispatched Responder', detail.responderName, 'None recorded'),
    field('Responder Contact Info', detail.responderContact, 'None recorded'),
    field('Dispatch / Admin Remarks', detail.remarks, 'No remarks'),

    heading('7. Activity History'),
    ...(detail.activity.length > 0
      ? detail.activity.map((item): PdfBlock => ({ text: `${item.time} — ${item.text}`, bullet: true, spaceBefore: 2 }))
      : [{ text: 'No activity recorded.', spaceBefore: 3 }]),
  ];
}

/** Downloads e.g. "incident-report-INC-2026-0012.pdf". */
export function downloadIncidentReportPdf(ticket: IncidentTicket, detail: IncidentReportDetail) {
  downloadBlob(buildTextPdf(reportBlocks(ticket, detail)), `incident-report-${ticket.id}.pdf`);
}
