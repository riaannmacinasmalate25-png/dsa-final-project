import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import filterIcon from '../../../assets/admin/inventory/filter-navy.svg';
import searchIcon from '../../../assets/records/search.svg';
import {
  formatResponderNote,
  RESPONSE_UNIT_OPTIONS,
  mapIncidentDtoToDetail,
  mapIncidentDtoToTicket,
  matchesAdminReportFilters,
  toBackendReviewStatus,
} from '../../../data/admin/incidentReports';
import type { ReviewDecisionValues } from '../../../features/admin/incident-report/components/ReviewDecisionFooter';
import type { ReportFilters } from '../../../features/admin/incident-report/components/ReportFilterBar';
import type { IncidentResponseDto } from '../../../features/incident-report/types';
import { REPORT_PARAM } from '../../../routes';
import {
  buildApiAssetUrl,
  getIncidentByIdentifier,
  getIncidentMetadata,
  listIncidents,
  subscribeToIncidentChanges,
  updateIncidentStatus,
} from '../../../services/api';
import { MobileTicketCard } from '../../features/incident-report/track/MobileTicketCard';
import { MobileReportFilterSheet } from './MobileReportFilterSheet';
import { MobileReportReviewSheet } from './MobileReportReviewSheet';
import { MobileMayorDecisionFooter } from '../../mayor/MobileMayorDecisionFooter';

const NO_FILTERS: ReportFilters = { search: '', status: 'all', priority: 'all', date: 'all' };

/**
 * Admin Incident Report on mobile (Figma Incident Report 1733:16614), live-connected to /api/incidents?view=admin.
 * readOnly is the Mayor's copy: the same tickets, and View Report shows the admin's decision as text with
 * Download Report instead of Cancel and Finish, as on the desktop Mayor page.
 */
export function MobileAdminIncidentReportPage({ readOnly = false }: { readOnly?: boolean }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [filters, setFilters] = useState(NO_FILTERS);
  const [filterOpen, setFilterOpen] = useState(false);
  const [reports, setReports] = useState<IncidentResponseDto[]>([]);
  const [responseUnits, setResponseUnits] = useState<readonly string[]>(RESPONSE_UNIT_OPTIONS);
  const [selectedReport, setSelectedReport] = useState<IncidentResponseDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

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
    void getIncidentMetadata()
      .then((meta) => {
        if (meta.responseUnits && meta.responseUnits.length > 0) {
          setResponseUnits(meta.responseUnits);
        }
      })
      .catch(() => {
        // Keep fallback response unit options
      });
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

  const activeSheetReport = openId
    ? reports.find((item) => item.referenceNumber.toLowerCase() === openId.toLowerCase()) ??
      (selectedReport?.referenceNumber.toLowerCase() === openId.toLowerCase() ? selectedReport : null)
    : null;

  const shown = reports.filter((item) => matchesAdminReportFilters(item, filters));
  const activeFilters = [filters.status, filters.priority, filters.date].filter((value) => value !== 'all').length;

  const open = (id: string) => {
    setSaveError(null);
    setSearchParams({ [REPORT_PARAM]: id });
  };
  const close = () => {
    setSaveError(null);
    setSearchParams({}, { replace: true });
  };

  const handleFinishReview = async (values: ReviewDecisionValues) => {
    if (!activeSheetReport || saving) return;
    setSaving(true);
    setSaveError(null);
    try {
      const backendStatus = toBackendReviewStatus(values.decision);
      const unit = values.responseUnit.trim();
      const officer = (values.officerInCharge || values.responderName).trim();
      const remarks = values.remarks.trim();
      const noteParts = [`Status set to ${backendStatus}`];
      if (unit) noteParts.push(`Assigned: ${unit}`);
      if (officer) noteParts.push(`In-Charge: ${officer}`);
      if (remarks) noteParts.push(remarks);

      const updated = await updateIncidentStatus(activeSheetReport.referenceNumber, {
        status: backendStatus,
        assignedResponseUnit: unit,
        assignedOfficerName: officer || undefined,
        dispatchUpdate: remarks,
        adminNotes: formatResponderNote(values.responderName, values.responderContact),
        note: noteParts.join(' — '),
        actor: officer || 'Barangay Action Center',
        linkWeather: true,
      });

      setReports((prev) =>
        prev.some((item) => item.referenceNumber === updated.referenceNumber)
          ? prev.map((item) => (item.referenceNumber === updated.referenceNumber ? updated : item))
          : [updated, ...prev],
      );
      setSelectedReport(updated);
      close();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save review changes.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section aria-labelledby="mobile-admin-tickets-title" className="flex flex-col px-6 pt-6 pb-8">
      <h1 id="mobile-admin-tickets-title" className="text-navy m-type-page-title">
        Active &amp; Recent Incident Tickets
      </h1>
      <p className="mt-0.5 text-sm text-ticket-ink">Live dispatch updates from Barangay Action Center</p>

      <div className="mt-4 flex gap-2">
        <label className="flex h-9.5 min-w-0 flex-1 items-center gap-2 rounded-full bg-card pl-3 shadow-raised focus-within:ring-2 focus-within:ring-primary">
          <img src={searchIcon} alt="" className="h-4.5 w-4.25 shrink-0" />
          <input
            type="search"
            value={filters.search}
            onChange={(event) => setFilters({ ...filters, search: event.target.value })}
            placeholder="Search Ticket ID or Purok"
            aria-label="Search Ticket ID or Purok"
            className="h-full min-w-0 flex-1 bg-transparent pr-3 text-sm text-ink-soft outline-none placeholder:text-placeholder"
          />
        </label>
        <button
          type="button"
          onClick={() => setFilterOpen(true)}
          aria-haspopup="dialog"
          className="m-chip shrink-0 cursor-pointer bg-card text-ink-soft shadow-raised"
        >
          <img src={filterIcon} alt="" className="h-3.25 w-4" />
          Filter
          {activeFilters > 0 && (
            <span className="flex size-5 items-center justify-center rounded-full bg-navy text-xs text-white">{activeFilters}</span>
          )}
        </button>
      </div>
      <p className="mt-3 text-xs font-medium text-ticket-ink tabular-nums">
        Showing {shown.length} of {reports.length} reports
      </p>

      <div className="mt-3 flex flex-col gap-5">
        {loading && shown.length === 0 ? (
          <p className="rounded-search bg-card py-8 text-center text-base text-ticket-ink shadow-raised">
            Loading incident reports...
          </p>
        ) : error ? (
          <p role="alert" className="rounded-search bg-card py-8 text-center text-base text-exit shadow-raised">
            {error}
          </p>
        ) : (
          <>
            {shown.map((item) => {
              const ticket = mapIncidentDtoToTicket(item);
              return (
                <MobileTicketCard
                  key={ticket.id}
                  ticket={ticket}
                  action={
                    <button
                      type="button"
                      onClick={() => open(ticket.id)}
                      className="m-btn w-full cursor-pointer border border-chip-border bg-ink text-white shadow-raised hover:bg-navy"
                    >
                      View Report
                    </button>
                  }
                />
              );
            })}
            {shown.length === 0 && (
              <p className="rounded-search bg-card py-8 text-center text-base text-ticket-ink shadow-raised">
                {reports.length === 0 ? 'No incident reports have been submitted yet.' : 'No reports match these filters.'}
              </p>
            )}
          </>
        )}
      </div>

      {filterOpen && <MobileReportFilterSheet filters={filters} onChange={setFilters} onClose={() => setFilterOpen(false)} />}
      {activeSheetReport && (() => {
        const ticket = mapIncidentDtoToTicket(activeSheetReport);
        const detail = mapIncidentDtoToDetail(activeSheetReport, buildApiAssetUrl);
        return (
          <MobileReportReviewSheet
            key={`${activeSheetReport.referenceNumber}-${activeSheetReport.updatedAt}`}
            ticket={ticket}
            detail={detail}
            responseUnitOptions={responseUnits}
            saving={saving}
            saveError={saveError}
            onFinish={readOnly ? undefined : handleFinishReview}
            onClose={close}
            readOnlyFooter={readOnly ? <MobileMayorDecisionFooter ticket={ticket} detail={detail} /> : undefined}
          />
        );
      })()}
    </section>
  );
}
