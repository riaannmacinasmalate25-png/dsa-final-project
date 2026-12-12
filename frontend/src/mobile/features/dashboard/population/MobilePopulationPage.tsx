import { useSearchParams } from 'react-router';
import { DEMOGRAPHIC_VIEWS, countFor, isDemographicKey, shareOfResidents } from '../../../../data/demographics';
import { DEMOGRAPHIC_APPEARANCE } from '../../../../features/dashboard/demographicAppearance';
import { useDemographics } from '../../../../features/dashboard/demographicsStore';
import type { DemographicKey } from '../../../../types/dashboard';
import { BackButton } from '../../../components/BackButton';
import { useScrollToTop } from '../../../useScrollToTop';
import { MobilePopulationDonut } from './MobilePopulationDonut';
import { MobilePopulationTab } from './MobilePopulationTab';
import { MobileStatTile } from './MobileStatTile';

interface MobilePopulationPageProps {
  onBack: () => void;
}

const format = (value: number) => value.toLocaleString('en-US');

/**
 * Demographics (Figma Population 1733:10784), opened from a dashboard card. The selected
 * group lives in ?view= like on desktop; the numbers follow the same rules as the desktop panel.
 */
export function MobilePopulationPage({ onBack }: MobilePopulationPageProps) {
  useScrollToTop();
  const [params, setParams] = useSearchParams();
  const raw = params.get('view');
  const activeKey: DemographicKey = isDemographicKey(raw) ? raw : 'population';
  const view = DEMOGRAPHIC_VIEWS.find((item) => item.key === activeKey) ?? DEMOGRAPHIC_VIEWS[0];
  const select = (key: DemographicKey) => setParams({ view: key }, { replace: true });

  const { data, source, purokCount } = useDemographics();
  const overview = view.key === 'population';
  const count = overview ? data.priorityResidents : countFor(data, view.key);
  const bg = DEMOGRAPHIC_APPEARANCE[view.key].bg;

  let status: string;
  if (source === 'sample') status = 'Sample data · could not reach the server';
  else if (source === 'live' && purokCount === 0) status = 'No purok records yet';
  else status = `Share of the barangay population · as of ${data.asOfLabel ?? '—'}`;

  return (
    <div className="flex flex-1 flex-col bg-mobile-page px-2 pt-4 pb-8">
      <div className="flex items-center gap-3.5 px-2">
        <BackButton onClick={onBack} tone="dark" />
        <h2 className="text-navy uppercase m-type-page-title">{view.tabLabel}</h2>
      </div>

      <section className="mt-3.5 flex flex-col rounded-sheet bg-card px-3.5 pt-4 pb-6 shadow-raised">
        <div role="tablist" aria-label="Demographic group" className="grid grid-cols-2 gap-x-4 gap-y-1.75">
          {DEMOGRAPHIC_VIEWS.map((item) => (
            <MobilePopulationTab key={item.key} view={item} active={item.key === activeKey} onSelect={() => select(item.key)} />
          ))}
        </div>

        <div role="tabpanel" className="flex flex-col">
          <div className="mt-6">
            <MobilePopulationDonut data={data} focus={view.key} centerLabel={view.centerLabel} />
          </div>
          <div className="mt-4 flex gap-1.5">
            <MobileStatTile
              bg={bg}
              title={overview ? 'Priority sectors' : 'Share of population'}
              value={`${shareOfResidents(data, count)}%`}
              caption={overview ? `${format(count)} residents` : 'of all residents'}
            />
            <MobileStatTile bg={bg} large title={overview ? 'Total residents' : 'Total count'} value={format(overview ? data.totalResidents : count)} />
          </div>
          <p className={`mt-5 text-center text-xs ${source === 'sample' ? 'font-semibold text-danger' : ''}`}>{status}</p>
          <p className="mt-3 border-t border-black px-4 pt-3 text-center text-xs">{view.description}</p>
        </div>
      </section>
    </div>
  );
}
