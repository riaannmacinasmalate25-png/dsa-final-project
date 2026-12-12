import { Link } from 'react-router';
import firstAidIcon from '../../../../assets/info-center/first-aid.svg';
import playIcon from '../../../../assets/info-center/play.svg';
import { FIRST_AID_PROCEDURES } from '../../../../data/informationCenter';
import { firstAidPath } from '../../../../routes';
import { useWithBase } from '../../../../lib/routeBase';

/** First Aid Procedures card (Figma firstaid/mobile 2554:10873). Each row opens its procedure popup. */
export function MobileFirstAidCard() {
  const withBase = useWithBase();
  return (
    <section aria-labelledby="mobile-first-aid-title" className="shrink-0 rounded-info bg-white pb-4 shadow-raised">
      <header className="flex h-9.75 items-center gap-3 border-b border-ink pl-2.5">
        <img src={firstAidIcon} alt="" className="h-5 w-auto" />
        <h2
          id="mobile-first-aid-title"
          className="text-navy font-body text-mobile-info-header font-extrabold tracking-mobile-info uppercase"
        >
          First Aid Procedures
        </h2>
      </header>
      <ul className="mt-2.5 flex flex-col gap-2.25 px-4">
        {FIRST_AID_PROCEDURES.map((procedure) => (
          <li key={procedure.id}>
            <Link
              to={withBase(firstAidPath(procedure.id))}
              className="flex h-mobile-aid-row items-center rounded-card bg-navy pr-4.5 pl-2 shadow-raised"
            >
              <span className="flex w-8 shrink-0 justify-center">
                <img src={procedure.icon} alt="" className="h-7 w-auto" />
              </span>
              <span className="ml-4.5 flex-1 font-body text-xs leading-4.25 font-extrabold tracking-mobile-info text-white uppercase">
                {procedure.label}
              </span>
              <img src={playIcon} alt="" className="h-4.5 w-auto" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
