import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import {
  mapIncidentDtoToDetail,
  mapIncidentDtoToTicket,
  matchesAdminReportFilters,
} from '../../../data/admin/incidentReports';
import { PageHeader } from '../../../components/PageHeader';
import { REPORT_PARAM } from '../../../routes';
import {
  buildApiAssetUrl,
  getIncidentByIdentifier,
  listIncidents,
  subscribeToIncidentChanges,
} from '../../../services/api';
import type { IncidentResponseDto } from '../../incident-report/types';
import { TicketCard } from '../../incident-report/track/TicketCard';
import { ReportFilterBar, type ReportFilters } from '../../admin/incident-report/components/ReportFilterBar';
import { ReportReviewModal } from '../../admin/incident-report/components/ReportReviewModal';
import { ViewReportButton } from '../../admin/incident-report/components/ViewReportButton';
import { MayorDecisionFooter } from './components/MayorDecisionFooter';
import { downloadIncidentReportPdf } from './reportPdf';

const NO_FILTERS: ReportFilters = { search: '', status: 'all', priority: 'all', date: 'all' };

/**
 * Mayor Incident Report: the Mayor's own copy of the Admin Incident Report (Figma 2263:14302),
 * routed under /mayor so the Mayor top bar stays. Live-connected to /api/incidents?view=admin, the same
 * tickets the admin page edits, and reloaded whenever the admin saves one. View Report is read-only here:
 * the admin's decision, response unit, responder and remarks show as plain text, with one Download Report
 * button (a PDF of the whole report) instead of Cancel and Finish.
 */
export function MayorIncidentReportPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [filters, setFilters] = useState(NO_FILTERS);
  const [reports, setReports] = useState<IncidentResponseDto[]>([]);
  const [selectedReport, setSelectedReport] = useState<IncidentResponseDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const openId = searchParams.get(REPORT_PARAM);

  const loadReports = useCallback(async () => {
    try {
      const data = await listIncidents({ view: 'admin' });
      setReports(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load incident reports.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadReports();
    }, 0);
    const unsubscribe = subscribeToIncidentChanges(() => {
      void loadReports();
    });
    return () => {
      window.clearTimeout(timer);
      unsubscribe();
    };
  }, [loadReports]);

  useEffect(() => {
    if (!openId) {
      return;
    }
    const matched = reports.find((item) => item.referenceNumber.toLowerCase() === openId.toLowerCase());
    if (matched) {
      return;
    }
    let active = true;
    void (async () => {
      try {
        const fetched = await getIncidentByIdentifier(openId, 'admin');
        if (active) setSelectedReport(fetched);
      } catch {
        // Ignore if ticket doesn't exist
      }
    })();
    return () => {
      active = false;
    };
  }, [openId, reports]);

  const activeModalReport = openId
    ? reports.find((item) => item.referenceNumber.toLowerCase() === openId.toLowerCase()) ??
      (selectedReport?.referenceNumber.toLowerCase() === openId.toLowerCase() ? selectedReport : null)
    : null;

  const activeTicket = activeModalReport ? mapIncidentDtoToTicket(activeModalReport) : null;
  const activeDetail = activeModalReport ? mapIncidentDtoToDetail(activeModalReport, buildApiAssetUrl) : null;

  const shown = reports.filter((item) => matchesAdminReportFilters(item, filters));
  const open = (id: string) => {
    setSearchParams({ [REPORT_PARAM]: id });
  };
  const close = () => {
    setSearchParams({}, { replace: true });
  };

  return (
    <>
    <PageHeader
      title="INCIDENT REPORT"
      subtitle="Official community reporting portal for hazards, emergencies, and rapid barangay response — Barangay 1, Bacacay BDRRMC."
    />
    <section aria-labelledby="admin-tickets-title" className="page-canvas">
      <header className="flex items-end justify-between">
        <div className="flex flex-col gap-1">
          <h2 id="admin-tickets-title" className="type-page-title">
            Active &amp; Recent Incident Tickets
          </h2>
          <p className="text-body leading-normal text-ticket-ink">Live dispatch updates from Barangay 1 Action Center</p>
        </div>
        <p className="flex h-8.5 items-center rounded-pill bg-showing px-4.5 text-body font-medium text-ticket-ink tabular-nums">
          Showing {shown.length} of {reports.length} reports
        </p>
      </header>
      <ReportFilterBar filters={filters} onChange={setFilters} />
      <div className="mt-4.75 flex flex-col gap-7.25">
        {loading && shown.length === 0 ? (
          <p className="rounded-search bg-card py-10 text-center text-body text-ticket-ink shadow-raised">
            Loading incident reports...
          </p>
        ) : error ? (
          <p role="alert" className="rounded-search bg-card py-10 text-center text-body text-exit shadow-raised">
            {error}
          </p>
        ) : (
          <>
            {shown.map((item) => {
              const ticket = mapIncidentDtoToTicket(item);
              return (
                <TicketCard
                  key={ticket.id}
                  ticket={ticket}
                  action={<ViewReportButton onClick={() => open(ticket.id)} />}
                />
              );
            })}
            {shown.length === 0 && (
              <p className="rounded-search bg-card py-10 text-center text-body text-ticket-ink shadow-raised">
                {reports.length === 0 ? 'No incident reports have been submitted yet.' : 'No reports match these filters.'}
              </p>
            )}
          </>
        )}
      </div>
      {activeTicket && activeDetail && (
        <ReportReviewModal
          ticket={activeTicket}
          detail={activeDetail}
          onClose={close}
          footer={
            <MayorDecisionFooter
              detail={activeDetail}
              onDownload={() => downloadIncidentReportPdf(activeTicket, activeDetail)}
            />
          }
        />
      )}
    </section>
    </>
  );
}
