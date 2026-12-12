import type { ReactNode } from 'react';
import { Link, useMatch } from 'react-router';
import plusIcon from '../../../../assets/incident-report/tab-new-report.svg';
import clockIcon from '../../../../assets/incident-report/tab-track-status.svg';
import { useIncidentReportForm } from '../../../../features/incident-report/IncidentReportLayout';
import { reportStepPath } from '../../../../features/incident-report/steps';
import { ROUTES } from '../../../../routes';

interface TabProps {
  to: string;
  current: boolean;
  icon: string;
  children: ReactNode;
}

function MobileReportTab({ to, current, icon, children }: TabProps) {
  return (
    <Link
      to={to}
      aria-current={current ? 'page' : undefined}
      className={`flex flex-1 flex-col items-center justify-center gap-1 rounded-card text-xs leading-[normal] ${
        current ? 'bg-mobile-tab-active font-bold text-navy' : 'font-medium text-mobile-tab-text'
      }`}
    >
      <img src={icon} alt="" className="size-5.25" />
      <span className="flex items-center gap-1">{children}</span>
    </Link>
  );
}

/** New Report / Track Status tabs (Figma "Incident Tabs" 1697:9686) with the live active count. */
export function MobileReportTabs() {
  const onTrackStatus = useMatch(ROUTES.trackStatus) !== null;
  const { activeCount } = useIncidentReportForm();

  return (
    <nav
      aria-label="Incident report"
      className="flex h-mobile-report-tabs items-center gap-1 border-b border-mobile-tab-border bg-white px-2.25 py-1.5"
    >
      <MobileReportTab to={reportStepPath('1')} current={!onTrackStatus} icon={plusIcon}>
        New Report
      </MobileReportTab>
      <MobileReportTab to={ROUTES.trackStatus} current={onTrackStatus} icon={clockIcon}>
        <span>Track Status</span>
        {activeCount !== null && (
          <span className="rounded-pill bg-primary px-1.5 py-0.5 text-white tabular-nums m-type-pill">
            {activeCount}
          </span>
        )}
      </MobileReportTab>
    </nav>
  );
}
