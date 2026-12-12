import { Link } from 'react-router';
import type { DemographicStat } from '../../../../types/dashboard';
import { DEMOGRAPHIC_APPEARANCE } from '../../../../features/dashboard/demographicAppearance';

interface MobileStatCardProps {
  stat: DemographicStat;
  to: string;
}

/** One demographic card in the scrolling row (Figma Stat card / Population ...). Same icons as desktop. */
export function MobileStatCard({ stat, to }: MobileStatCardProps) {
  const look = DEMOGRAPHIC_APPEARANCE[stat.key];
  return (
    <Link
      to={to}
      className={`flex h-mobile-stat-h w-mobile-stat shrink-0 snap-start items-center gap-2 rounded-card border border-black/4 pr-3.5 pl-3 text-card shadow-card ${look.bg}`}
    >
      <img src={look.icon} alt="" className="size-8 shrink-0 object-contain" />
      <span className="flex min-w-0 flex-col font-bold">
        <span className="text-mobile-stat-label">{stat.label}</span>
        <span className="tabular-nums m-type-kpi-value">{stat.value.toLocaleString('en-US')}</span>
      </span>
    </Link>
  );
}
