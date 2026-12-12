import { Link } from 'react-router';
import phoneIcon from '../../../../assets/info-center/phone-call.svg';
import { useHotlineRows } from '../../../../features/hotlines/useHotlines';
import { hotlinesPath } from '../../../../routes';
import { MobileHotlineItem } from '../../dashboard/components/MobileHotlineItem';
import { useWithBase } from '../../../../lib/routeBase';

/** Emergency Hotlines card (Figma emergencyHotlines 2554:11050). See More opens Hotlines - Police, like desktop. */
export function MobileInfoHotlinesCard() {
  const barangayHotlines = useHotlineRows('barangay');
  const withBase = useWithBase();
  return (
    <section
      aria-labelledby="mobile-info-hotlines-title"
      className="shrink-0 rounded-mobile-info-hotlines bg-white pb-3.25 shadow-raised"
    >
      <header className="flex h-14.25 items-center gap-2.5 border-b border-ink/30 pl-2.5">
        <img src={phoneIcon} alt="" className="size-8.25" />
        <h2
          id="mobile-info-hotlines-title"
          className="text-navy font-body text-mobile-info-header font-extrabold tracking-mobile-info uppercase"
        >
          Emergency Hotlines
        </h2>
      </header>
      <ul className="mt-3.75 flex flex-col gap-2.5 px-4.25">
        {barangayHotlines.map((hotline) => (
          <li key={hotline.id}>
            <MobileHotlineItem hotline={hotline} tone="dark" compact />
          </li>
        ))}
      </ul>
      <Link
        to={withBase(hotlinesPath('police'))}
        className="m-btn mx-3.25 mt-2.5 flex rounded-mobile-info-pill bg-ink font-heading font-bold text-white shadow-raised"
      >
        See More Hotlines →
      </Link>
    </section>
  );
}
