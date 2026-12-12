import { Outlet } from 'react-router';
import { IncidentReportProvider } from '../../../features/incident-report/IncidentReportLayout';
import { MobileReportTabs } from './components/MobileReportTabs';

/** Shared frame for the mobile report form and Track Status: page header, tabs bar, then the current view (Figma Component 105). */
export function MobileIncidentReportLayout() {
  return (
    <IncidentReportProvider>
      <div className="flex flex-1 flex-col">
        <header className="border-b border-ticket-rule bg-white px-5 pt-1.5 pb-2">
          <h1 className="font-heading text-mobile-page-title font-semibold text-heading">INCIDENT REPORT</h1>
          <p className="text-xs leading-5 text-subtitle-ink">
            Official community reporting portal for hazards, emergencies, and rapid barangay response — Barangay 1,
            Bacacay BDRRMC.
          </p>
        </header>
        <MobileReportTabs />
        <div className="flex flex-1 flex-col gap-3 px-6.5 pt-3 pb-5">
          <Outlet />
        </div>
      </div>
    </IncidentReportProvider>
  );
}
