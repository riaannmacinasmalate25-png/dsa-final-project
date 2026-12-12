import { useEffect, useRef } from 'react';
import { Link, useMatch } from 'react-router';
import tabEarthquake from '../../../../assets/info-center/mobile/tab-earthquake.svg';
import tabFire from '../../../../assets/info-center/mobile/tab-fire.svg';
import tabFlood from '../../../../assets/info-center/mobile/tab-flood.svg';
import tabHome from '../../../../assets/info-center/mobile/tab-home.svg';
import tabLandslide from '../../../../assets/info-center/mobile/tab-landslide.svg';
import tabTyphoon from '../../../../assets/info-center/mobile/tab-typhoon.svg';
import tabVolcanic from '../../../../assets/info-center/mobile/tab-volcanic.svg';
import { INFO_TABS } from '../../../../data/informationCenter';
import { useWithBase } from '../../../../lib/routeBase';
import { ROUTES, infoGuidePath } from '../../../../routes';
import type { InfoTabKey } from '../../../../types/infoCenter';

const tabPath = (key: InfoTabKey) => (key === 'home' ? ROUTES.infoCenter : infoGuidePath(key));

/** 21px mobile tab icons from Figma Info Center Tabs (2554:11334). */
const MOBILE_TAB_ICONS: Record<InfoTabKey, string> = {
  home: tabHome,
  typhoon: tabTyphoon,
  volcanic: tabVolcanic,
  landslide: tabLandslide,
  flood: tabFlood,
  earthquake: tabEarthquake,
  fire: tabFire,
};

/**
 * Info Center Tabs (Figma 2554:11334): Home plus the six guides, scrolling sideways.
 * The current tab scrolls into view, like the Figma variants for Volcanic to Fire.
 */
export function MobileInfoTabs() {
  const withBase = useWithBase();
  const topic = useMatch(withBase(`${ROUTES.infoCenter}/:topic`))?.params.topic;
  const currentKey = INFO_TABS.find((tab) => tab.key === topic)?.key ?? 'home';
  const currentRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    currentRef.current?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [currentKey]);

  return (
    <nav
      aria-label="Information Center"
      className="flex h-mobile-info-tabs shrink-0 items-center gap-1 overflow-x-auto border-b border-mobile-tab-border bg-white px-2.25 [scrollbar-width:none]"
    >
      {INFO_TABS.map((tab) => {
        const current = tab.key === currentKey;
        return (
          <Link
            key={tab.key}
            ref={current ? currentRef : undefined}
            to={withBase(tabPath(tab.key))}
            aria-current={current ? 'page' : undefined}
            className={`flex h-mobile-info-tab-h w-mobile-info-tab-w shrink-0 flex-col items-center justify-center gap-0.75 rounded-card font-heading text-mobile-info-tab leading-[normal] ${
              current ? 'bg-mobile-tab-active font-bold text-navy' : 'font-medium text-mobile-tab-text'
            }`}
          >
            <img src={MOBILE_TAB_ICONS[tab.key]} alt="" className="size-5.25" />
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
