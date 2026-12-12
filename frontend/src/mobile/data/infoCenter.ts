import panelEarthquake from '../../assets/info-center/facts/earthquake.jpg';
import panelFire from '../../assets/info-center/facts/fire.jpg';
import panelFlood from '../../assets/info-center/facts/flood.jpg';
import panelLandslide from '../../assets/info-center/facts/landslide.jpg';
import panelTyphoon from '../../assets/info-center/facts/typhoon.jpg';
import panelVolcanic from '../../assets/info-center/facts/volcanic.jpg';
import slideEarthquake from '../../assets/info-center/mobile/fact-slide-earthquake.jpg';
import slideFire from '../../assets/info-center/mobile/fact-slide-fire.jpg';
import slideLandslide from '../../assets/info-center/mobile/fact-slide-landslide.jpg';
import { GO_BAG_COLUMNS } from '../../data/informationCenter';
import type { InfoTopic } from '../../routes';
import type { GoBagItem, GuidePhase } from '../../types/infoCenter';

interface MobileFactArticle {
  title: string;
  /** Source link, shown in full under the title. */
  url: string;
  text: string;
}

/** Text of a "… Facts" popup. */
export interface MobileFacts {
  popupTitle: string;
  /** Photo at the top of the popup (the desktop facts panel photo). */
  image: string;
  articles: readonly MobileFactArticle[];
}

export interface MobileFactSlide {
  topic: InfoTopic;
  title: string;
  /** Slide photo, under a dark gradient. */
  image: string;
  /** Popup opened by the slide. */
  facts?: MobileFacts;
}

/** Copied from the mobile Figma facts popup. */
const TYPHOON_FACTS: MobileFacts = {
  popupTitle: 'Typhoon facts',
  image: panelTyphoon,
  articles: [
    {
      title: 'What is the difference between a typhoon, cyclone, and hurricane?',
      url: 'https://gpm.nasa.gov/resources/faq/what-difference-between-typhoon-cyclone-and-hurricane',
      text: '"Typhoon" is the common term used specifically for a tropical cyclone that forms in the West Pacific, whereas the same weather system is called a "cyclone" in the Indian Ocean.',
    },
    {
      title: 'What Are Typhoons? Causes, Impacts and Solutions',
      url: 'https://climateimpactstracker.com/what-are-typhoons-causes-impacts-and-solutions',
      text: 'Typhoons are tropical cyclones occurring in the western Pacific region that typically form close to the equator because they rely on warm ocean conditions.',
    },
  ],
};

/** Copied from the mobile Figma facts popup. */
const VOLCANIC_FACTS: MobileFacts = {
  popupTitle: 'Volcanic eruption facts',
  image: panelVolcanic,
  articles: [
    {
      title: 'Introduction to Volcanoes',
      url: 'https://www.phivolcs.dost.gov.ph/introduction-to-volcanoes',
      text: 'Volcanic hazards indirectly associated with an eruption include lahar, flooding, debris avalanche, landslide, volcanic tsunami, and ground deformation such as subsidence and fissuring.',
    },
    {
      title: 'Volcanic eruptions',
      url: 'https://www.ifrc.org/our-work/what-disaster/volcanic-eruptions',
      text: 'A volcanic eruption occurs when gas and/or lava are released from a volcano—sometimes explosively—though volcanoes also provide a number of environmental benefits.',
    },
  ],
};

/** Copied from the mobile Figma facts popup. */
const LANDSLIDE_FACTS: MobileFacts = {
  popupTitle: 'Landslide facts',
  image: panelLandslide,
  articles: [
    {
      title: 'Introduction to Landslide',
      url: 'https://www.phivolcs.dost.gov.ph/introduction-to-landslide',
      text: 'A landslide is the mass movement of rock, soil, and debris down a slope due to gravity, which occurs when the driving force is greater than the resisting force.',
    },
    {
      title: 'Understanding landslides',
      url: 'https://www.bgs.ac.uk',
      text: 'A landslide is a mass movement of material down the slope of a hill or cliff that can happen suddenly or move slowly over long periods of time.',
    },
  ],
};

/** Copied from the mobile Figma facts popup (closing quote added after "stream."). */
const FLOOD_FACTS: MobileFacts = {
  popupTitle: 'Flood facts',
  image: panelFlood,
  articles: [
    {
      title: 'Floods',
      url: 'https://pagasa.dost.gov.ph/learning-tools/floods',
      text: 'Flood is "an abnormal progressive rise in the water level of a stream that may result in the overflowing by the water of the normal confines of the stream."',
    },
    {
      title: 'Severe Weather 101: Flood Basics',
      url: 'https://www.nssl.noaa.gov/education/svrwx101/floods',
      text: 'Flooding is an overflowing of water onto land that is normally dry. Floods can happen during heavy rains, when ocean waves come on shore, when snow melts.',
    },
  ],
};

/** Copied from the mobile Figma facts popup. */
const EARTHQUAKE_FACTS: MobileFacts = {
  popupTitle: 'Earthquake facts',
  image: panelEarthquake,
  articles: [
    {
      title: 'Introduction to Earthquake',
      url: 'https://www.phivolcs.dost.gov.ph',
      text: 'Tectonic earthquakes occur when there is a sudden movement along faults and plate boundaries, while volcanic earthquakes are induced by rising magma beneath active volcanoes.',
    },
    {
      title: 'Earthquake | Definition, Causes, Effects, & Facts',
      url: 'https://www.britannica.com',
      text: 'Earthquakes generate different types of seismic waves—including P (primary) waves that travel fastest through the Earth and slower S (secondary) waves that cause the most structural shaking.',
    },
  ],
};

/** Copied from the mobile Figma facts popup. */
const FIRE_FACTS: MobileFacts = {
  popupTitle: 'Facts about fire',
  image: panelFire,
  articles: [
    {
      title: 'Dangers of Fire - Fire Department',
      url: 'https://www.purdue.edu/ehps/fire/dangers-of-fire',
      text: 'Skin can burn with permanent injuries at 160 degrees. The heat given off from a fire can kill, and if super heated air is inhaled, it can scorch lungs.',
    },
    {
      title: 'Fire Hazards - an overview',
      url: 'https://www.sciencedirect.com/topics/engineering/fire-hazards',
      text: 'Fire hazard expresses the potential fire behaviour for a fuel type, control, and fire effects.',
    },
  ],
};

/** "Facts about …" slides after the title slide (Figma educFacts/mobile 2554:10439), in the Figma order. */
export const MOBILE_FACT_SLIDES: readonly MobileFactSlide[] = [
  { topic: 'typhoon', title: 'Facts about Typhoon', image: panelTyphoon, facts: TYPHOON_FACTS },
  { topic: 'volcanic', title: 'Facts about Volcanic Eruption', image: panelVolcanic, facts: VOLCANIC_FACTS },
  { topic: 'landslide', title: 'Facts about Landslide', image: slideLandslide, facts: LANDSLIDE_FACTS },
  { topic: 'flood', title: 'Facts about Flood', image: panelFlood, facts: FLOOD_FACTS },
  { topic: 'earthquake', title: 'Facts about Earthquake', image: slideEarthquake, facts: EARTHQUAKE_FACTS },
  { topic: 'fire', title: 'Facts about Fire', image: slideFire, facts: FIRE_FACTS },
];

const GO_BAG_ITEMS = new Map(GO_BAG_COLUMNS.flat().map((item) => [item.id, item]));
const pick = (ids: readonly string[]): GoBagItem[] =>
  ids.map((id) => GO_BAG_ITEMS.get(id)).filter((item): item is GoBagItem => item !== undefined);

/** Go-Bag checklist in two columns of seven, in the mobile Figma order (gobag/mobile 2554:10928). */
export const MOBILE_GO_BAG_COLUMNS: readonly (readonly GoBagItem[])[] = [
  pick(['water', 'documents', 'goggles', 'clothes', 'lighter', 'masks', 'first-aid-kit']),
  pick(['cash', 'flashlight', 'power-bank', 'sanitation', 'medications', 'food', 'radio']),
];

/**
 * Guide phases whose two pictures the mobile Figma (2554:10978-11282) stacks in the opposite
 * order to desktop: the picture with the headline text goes first.
 */
export const MOBILE_GUIDE_SWAPPED_IMAGES: ReadonlySet<`${InfoTopic}-${GuidePhase}`> = new Set([
  'typhoon-during',
  'landslide-before',
  'landslide-during',
  'flood-before',
  'flood-during',
  'flood-after',
  'earthquake-before',
] as const);
