import { countFor, formatShare } from '../../../../data/demographics';
import type { DemographicView } from '../../../../types/dashboard';
import { DEMOGRAPHIC_APPEARANCE } from '../../demographicAppearance';
import { useDemographics } from '../../demographicsStore';
import { DisabilityBreakdown } from './DisabilityBreakdown';
import { PopulationDonut } from './PopulationDonut';
import { StatTile } from './StatTile';

interface DemographicsPanelProps {
  view: DemographicView;
}

const format = (value: number) => value.toLocaleString('en-US');

/** Chart area: donut, two stat tiles and the group's description (Figma: Demographic variants). */
export function DemographicsPanel({ view }: DemographicsPanelProps) {
  const { data, source, purokCount } = useDemographics();
  const overview = view.key === 'population';
  const count = overview ? data.priorityResidents : countFor(data, view.key);
  const bg = DEMOGRAPHIC_APPEARANCE[view.key].bg;

  let status: string;
  if (source === 'sample') status = 'Sample data · could not reach the server';
  else if (source === 'live' && purokCount === 0) status = 'No purok records yet';
  else status = `Share of the barangay population · as of ${data.asOfLabel ?? '—'}`;

  return (
    <div role="tabpanel" className="flex flex-1 flex-col px-6 pt-2.5 pb-4">
      <p className={`text-caption ${source === 'sample' ? 'font-semibold text-danger' : ''}`}>{status}</p>

      <div className="flex flex-1 items-center justify-evenly">
        <PopulationDonut data={data} focus={view.key} centerLabel={view.centerLabel} />
        <div className="flex flex-col gap-6.5">
          <StatTile
            bg={bg}
            title={overview ? 'Priority sectors' : 'Share of population'}
            value={formatShare(data, count)}
            caption={overview ? `${format(count)} residents` : 'of all residents'}
          />
          <StatTile
            bg={bg}
            large
            title={overview ? 'Total residents' : 'Total count'}
            value={format(overview ? data.totalResidents : count)}
            caption="residents"
          />
        </div>
      </div>

      {view.key === 'pwd' && <DisabilityBreakdown breakdown={data.disabilityBreakdown} className="border-t border-black pt-3" />}
      <p className="border-t border-black pt-3 text-center text-caption">{view.description}</p>
    </div>
  );
}
