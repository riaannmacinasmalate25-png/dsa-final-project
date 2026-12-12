import { FAMILIES_REACHED, GROUPS_SERVED, type EvacuationCenterRelief } from '../../../data/mayor/dashboard';
import { formatNumber, servedFill } from '../format';
import { ProgressBar, SectionCard, SectionHeader } from './ui';

interface ReliefReceivedCardProps {
  centers: readonly EvacuationCenterRelief[];
  onOpenCenter: (center: EvacuationCenterRelief) => void;
}

/** "Relief received" (Figma 284:3183), full page width: people served overall, by group and by purok. */
export function ReliefReceivedCard({ centers, onOpenCenter }: ReliefReceivedCardProps) {
  const served = centers.reduce((sum, c) => sum + c.served, 0);
  const registered = centers.reduce((sum, c) => sum + c.registered, 0);
  const percent = registered > 0 ? Math.round((served / registered) * 100) : 0;

  return (
    <SectionCard label="Relief received">
      <SectionHeader title="Relief received" subtitle="People who have received relief goods" />
      <div className="flex flex-col gap-4">
        <p className="flex items-baseline gap-2.5">
          <span className="font-heading text-[56px] leading-none font-bold text-navy tabular-nums">{formatNumber(served)}</span>
          <span className="font-heading text-card-title font-semibold text-muted">of {formatNumber(registered)} evacuees</span>
        </p>
        <ProgressBar percent={percent} fill="bg-mayor-served" height="h-3.5" label="Evacuees served" />
        <p className="font-heading text-subtitle font-semibold text-mayor-served">
          {percent}% served · {formatNumber(registered - served)} still waiting · {formatNumber(FAMILIES_REACHED)} families reached
        </p>
      </div>
      {/* The four groups in one row of equal tiles, directly below the evacuee figures. */}
      <ul aria-label="Served by group" className="grid grid-cols-4 gap-card-gap">
        {GROUPS_SERVED.map((group) => (
          <li key={group.key} className={`flex flex-col gap-0.5 rounded-card px-4 py-3 ${group.tone}`}>
            <span className="font-heading text-label font-semibold text-card">{group.label}</span>
            <span className="font-heading text-[26px] leading-tight font-bold text-white tabular-nums">{formatNumber(group.value)}</span>
          </li>
        ))}
      </ul>
      <h3 className="font-heading text-body font-bold text-mayor-title">By purok</h3>
      <ul className="grid grid-cols-3 gap-card-gap">
        {centers.map((center) => (
          <li key={center.id}>
            <button
              type="button"
              onClick={() => onOpenCenter(center)}
              className="flex w-full cursor-pointer flex-col gap-2 rounded-card bg-mayor-tile px-4 py-3 text-left transition-colors hover:bg-mayor-close focus-visible:outline-2 focus-visible:outline-primary"
            >
              <span className="flex w-full items-start justify-between whitespace-nowrap">
                <span className="font-heading text-body font-bold text-navy">{center.barangay}</span>
                <span className="font-heading text-subtitle font-semibold text-mayor-meta">
                  {formatNumber(center.served)} / {formatNumber(center.registered)} served
                </span>
              </span>
              <ProgressBar
                percent={center.registered > 0 ? (center.served / center.registered) * 100 : 0}
                fill={servedFill(center.served, center.registered)}
                label={`${center.barangay} served`}
                stub
              />
            </button>
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}
