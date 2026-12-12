import { Link } from 'react-router';
import chevronIcon from '../../../assets/records/arrow-down.svg';
import type { IncidentReportSummary } from '../../../data/admin/dashboard';
import { INCIDENT_TYPE } from '../../../features/admin/dashboard/components/incidentColors';
import { adminReportPath } from '../../../routes';

/** default: one-line preview. expanded: contact, details and View Report. collapsed: thin coloured bar. */
export type MobileIncidentMode = 'default' | 'expanded' | 'collapsed';

export interface MobileAdminIncidentSummary extends Omit<IncidentReportSummary, 'type'> {
  type: string;
}

interface MobileAdminIncidentItemProps {
  incident: MobileAdminIncidentSummary;
  mode: MobileIncidentMode;
  onToggle: () => void;
}

/**
 * One incident on the mobile admin dashboard (Figma Incident Item (Mobile) 1759:12415).
 * Tap to expand or collapse; the expanded card's View Report (1759:12413) opens that report.
 */
export function MobileAdminIncidentItem({ incident, mode, onToggle }: MobileAdminIncidentItemProps) {
  const type = INCIDENT_TYPE[incident.type.toLowerCase()] ?? INCIDENT_TYPE.other;

  if (mode === 'collapsed') {
    return (
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={false}
        aria-label={`${type.label} report from ${incident.reporter}`}
        className={`block h-7.25 w-full cursor-pointer rounded-md border border-black/4 shadow-chip-sm ${type.bg}`}
      />
    );
  }

  const expanded = mode === 'expanded';
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className="flex w-full cursor-pointer flex-col gap-0.75 rounded-md border border-black/4 bg-surface px-4 py-3 text-left text-ink shadow-chip-sm"
      >
        <span className="flex w-full items-center gap-1.5">
          <span className={`rounded-[11px] px-3 py-0.5 text-sm font-semibold text-white ${type.bg}`}>{type.label}</span>
          <span className="flex-1" />
          <span className="text-xs">{incident.timeAgo}</span>
          <img src={chevronIcon} alt="" className={`size-4.5 transition-transform ${expanded ? 'rotate-180' : ''}`} />
        </span>
        <span className="mt-1 text-sm font-bold">{incident.reporter}</span>
        <span className="text-xs font-medium">{incident.location}</span>
        {expanded ? (
          <>
            <span className="text-xs font-medium">{incident.contact}</span>
            <span className="mt-1.5 h-px bg-ink/50" />
            <span className="mt-2.5 text-sm font-bold">Details From Reporter</span>
            <span className="mt-1 text-xs leading-4.25 font-medium break-words whitespace-pre-line">{incident.details}</span>
          </>
        ) : (
          <span className="truncate text-xs font-medium">{incident.preview}</span>
        )}
      </button>
      {expanded && (
        <Link
          to={adminReportPath(incident.ticketId)}
          className="m-btn-compact bg-navy text-white shadow-chip-sm hover:brightness-125"
        >
          View Report
        </Link>
      )}
    </div>
  );
}
