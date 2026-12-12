import { FAMILIES_REACHED, GROUPS_SERVED, type EvacuationCenterRelief } from '../../data/mayor/dashboard';
import { formatNumber, servedFill } from '../../features/mayor/format';
import { ProgressBar } from '../../features/mayor/components/ui';

interface MobileReliefReceivedCardProps {
  centers: readonly EvacuationCenterRelief[];
  onOpenCenter: (center: EvacuationCenterRelief) => void;
}

/** "Relief received" on mobile: the overall figure, the four groups as a 2 × 2 grid, then one tappable row per purok. */
export function MobileReliefReceivedCard({ centers, onOpenCenter }: MobileReliefReceivedCardProps) {
  const served = centers.reduce((sum, c) => sum + c.served, 0);
  const registered = centers.reduce((sum, c) => sum + c.registered, 0);
  const percent = registered > 0 ? Math.round((served / registered) * 100) : 0;

  return (
    <section aria-labelledby="mayor-relief-title" className="flex flex-col gap-3 rounded-[14px] border border-mobile-tab-border bg-white p-4">
      <header className="flex flex-col gap-0.5">
        <h2 id="mayor-relief-title" className="text-mayor-title uppercase m-type-section-header">
          Relief received
        </h2>
        <p className="text-mayor-subtitle m-type-subtitle">People who have received relief goods</p>
      </header>

      <div className="flex flex-col gap-2">
        <p className="flex flex-wrap items-baseline gap-x-2">
          <span className="font-heading text-[40px] leading-none font-bold text-navy tabular-nums">{formatNumber(served)}</span>
          <span className="font-semibold text-muted m-type-body">of {formatNumber(registered)} evacuees</span>
        </p>
        <ProgressBar percent={percent} fill="bg-mayor-served" height="h-3" label="Evacuees served" />
        <p className="font-semibold text-mayor-served m-type-label">
          {percent}% served · {formatNumber(registered - served)} still waiting · {formatNumber(FAMILIES_REACHED)} families reached
        </p>
      </div>

      <ul aria-label="Served by group" className="grid grid-cols-2 gap-2">
        {GROUPS_SERVED.map((group) => (
          <li key={group.key} className={`flex flex-col gap-0.5 rounded-card px-3 py-2.5 ${group.tone}`}>
            <span className="font-semibold text-card m-type-caption">{group.label}</span>
            <span className="text-white tabular-nums m-type-kpi-value">{formatNumber(group.value)}</span>
          </li>
        ))}
      </ul>

      <h3 className="text-mayor-title m-type-card-title">By purok</h3>
      <ul className="flex flex-col gap-2">
        {centers.map((center) => (
          <li key={center.id}>
            <button
              type="button"
              onClick={() => onOpenCenter(center)}
              aria-haspopup="dialog"
              className="flex min-h-11 w-full cursor-pointer flex-col gap-2 rounded-card bg-mayor-tile px-3.5 py-3 text-left active:bg-mayor-close focus-visible:outline-2 focus-visible:outline-primary"
            >
              <span className="flex w-full items-center justify-between gap-2">
                <span className="text-navy m-type-row-title font-bold">{center.barangay}</span>
                <span className="flex items-center gap-1.5 font-semibold text-mayor-meta m-type-caption tabular-nums">
                  {formatNumber(center.served)} / {formatNumber(center.registered)} served
                  <span aria-hidden className="text-base leading-none text-navy">›</span>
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
    </section>
  );
}
