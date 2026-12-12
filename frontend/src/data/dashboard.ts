import cycloneImage from '../assets/dashboard/news-cyclone.jpg';
import volcanicImage from '../assets/dashboard/news-volcanic.jpg';
import type { HotlineAgency } from '../routes';
import { EVACUATION_CENTERS } from './evacuation';
import type { EvacuationCenterNearby, HotlineCategory, NewsSlide, WeatherReading } from '../types/dashboard';

/** Mock data for the Main Dashboard. Values follow the Figma frame (node 413:354). */

export const WEATHER_TODAY: WeatherReading = {
  dateLabel: 'Wednesday, November 18',
  temperatureC: 28,
  temperatureF: 82,
  feelsLikeC: 30,
  windKph: 45,
  humidityPct: 92,
  rainChancePct: 90,
  uvIndex: 2.1,
};

export const NEWS_SLIDES: readonly NewsSlide[] = [
  {
    id: 'cyclones',
    category: 'Philippine tropical cyclones',
    headline: 'After Typhoon Samuel’s exit, Philippines likely storm-free in coming days',
    source: 'Rappler',
    url: 'https://www.rappler.com/philippines/weather/typhoon-samuel-northeast-monsoon-update-pagasa-forecast-november-10-2026-8am/',
    image: cycloneImage,
  },
  {
    id: 'volcanic',
    category: 'Volcanic activity',
    headline: 'Storm surge, lahar flow alert up in Bicol and Visayas region',
    source: 'GMA News',
    url: 'https://www.gmanetwork.com/news/topstories/nation/965435/storm-surge-lahar-flow-flood-hit-bicol-catanduanes-amid-uwan-ocd/story/',
    image: volcanicImage,
  },
];

export const HOTLINE_TABS: readonly { key: HotlineCategory; label: string }[] = [
  { key: 'flood', label: 'Flood' },
  { key: 'fire', label: 'Fire' },
  { key: 'crime', label: 'Crime' },
  { key: 'rescue', label: 'Rescue' },
];

/** Which Emergency Hotlines entry each disaster tab shows (numbers come from the same API as that page). */
export const DISASTER_HOTLINE_SOURCE: Readonly<Record<HotlineCategory, { agency: HotlineAgency; id: string }>> = {
  flood: { agency: 'rescue', id: 'bacacay-mdrrmo' },
  fire: { agency: 'fire', id: 'bfp-bacacay' },
  crime: { agency: 'police', id: 'bacacay-police' },
  rescue: { agency: 'police', id: 'national-emergency' },
};

export const NEAREST_EVACUATION: readonly EvacuationCenterNearby[] = EVACUATION_CENTERS.map(
  ({ id, name, address, distanceKm }) => ({ id, name, address, distanceKm }),
);
