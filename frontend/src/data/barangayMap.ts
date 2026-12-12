import type {
  DisasterHazardType,
  HazardLandZone,
  HazardRiskLevel,
  LatLng,
  MapLayerKey,
  MapMarker,
  MapZone,
} from '../types/dashboard';
import { EVACUATION_CENTERS } from './evacuation';

/** Map view, default planning zones, and official Barangay 1 (Poblacion, Bacacay) hazard map data. */

export const MAP_CENTER: LatLng = [13.2938, 123.7932];
export const MAP_ZOOM = 15;

export const MAP_LAYERS: readonly { key: MapLayerKey; label: string; dotClass: string }[] = [
  { key: 'upland', label: 'Upland areas', dotClass: 'bg-zone-safe' },
  { key: 'flood', label: 'Flood zones', dotClass: 'bg-primary' },
  { key: 'lahar', label: 'Lahar zones', dotClass: 'bg-danger' },
  { key: 'storm-surge', label: 'Storm surge zones', dotClass: 'bg-purple-600' },
  { key: 'other-hazards', label: 'Other hazard zones', dotClass: 'bg-amber-500' },
  { key: 'evacuation', label: 'Evacuation centers & perimeters', dotClass: 'bg-sky-600' },
];

export const DEFAULT_MAP_LAYERS: Record<MapLayerKey, boolean> = {
  upland: true,
  flood: true,
  lahar: true,
  'storm-surge': true,
  'other-hazards': true,
  evacuation: true,
};

export const SAFE_ZONES: readonly MapZone[] = [
  {
    id: 'safe-1',
    name: 'Upland areas (Purok 3 & BECS Grounds)',
    description: 'Elevated inland terrain near Bacacay East Central School (check hazard layers for lahar or landslide risk)',
    polygon: [
      [13.2928, 123.7888],
      [13.2936, 123.7916],
      [13.2904, 123.7934],
      [13.2886, 123.7926],
      [13.2896, 123.7892],
    ],
  },
];

export const DANGER_ZONES: readonly MapZone[] = [
  {
    id: 'danger-1',
    name: 'Purok 1 – Purok 2 Coastal Strip',
    description: 'Prone to storm surge, coastal flooding, and lahar flow',
    polygon: [
      [13.2971, 123.7922],
      [13.2969, 123.7966],
      [13.2952, 123.7968],
      [13.2953, 123.7920],
    ],
  },
];

export const EVACUATION_MARKERS: readonly MapMarker[] = EVACUATION_CENTERS.map(({ id, name, position }) => ({
  id,
  name,
  position,
}));

export const HAZARD_TYPE_META: Record<
  DisasterHazardType,
  { label: string; defaultDescription: string; badgeClass: string; color: string }
> = {
  lahar: {
    label: 'Lahar',
    defaultDescription: 'This zone is susceptible to lahar flow during volcanic eruptions or heavy rainfall.',
    badgeClass: 'border-danger/35 bg-danger/12 text-danger',
    color: '#e63539',
  },
  flood: {
    label: 'Flood',
    defaultDescription: 'This zone is susceptible to flooding during prolonged or intense rainfall.',
    badgeClass: 'border-primary/35 bg-primary/12 text-primary',
    color: '#1f5fa8',
  },
  'storm-surge': {
    label: 'Storm Surge',
    defaultDescription: 'This coastal zone is susceptible to storm surge inundation during tropical cyclones.',
    badgeClass: 'border-purple-600/35 bg-purple-600/12 text-purple-700',
    color: '#7e22ce',
  },
  landslide: {
    label: 'Landslide',
    defaultDescription: 'This sloped zone is susceptible to soil erosion and landslides.',
    badgeClass: 'border-amber-600/35 bg-amber-500/15 text-amber-800',
    color: '#d97706',
  },
  typhoon: {
    label: 'Typhoon',
    defaultDescription: 'This zone is exposed to severe typhoon winds and flying debris.',
    badgeClass: 'border-sky-600/35 bg-sky-500/15 text-sky-800',
    color: '#0284c7',
  },
  earthquake: {
    label: 'Earthquake',
    defaultDescription: 'This zone has elevated seismic ground-shaking or liquefaction risk.',
    badgeClass: 'border-orange-600/35 bg-orange-500/15 text-orange-800',
    color: '#ea580c',
  },
  fire: {
    label: 'Fire',
    defaultDescription: 'This dense residential zone has high fire spread susceptibility.',
    badgeClass: 'border-red-600/35 bg-red-500/15 text-red-700',
    color: '#dc2626',
  },
};

export const HAZARD_RISK_META: Record<
  HazardRiskLevel,
  { label: string; zoneClass: string; pillClass: string }
> = {
  'very-high': {
    label: 'Very High',
    zoneClass: 'map-zone map-zone--very-high',
    pillClass: 'bg-danger text-white',
  },
  high: {
    label: 'High',
    zoneClass: 'map-zone map-zone--high',
    pillClass: 'bg-orange-500 text-white',
  },
  moderate: {
    label: 'Moderate',
    zoneClass: 'map-zone map-zone--moderate',
    pillClass: 'bg-purple-600 text-white',
  },
  low: {
    label: 'Low',
    zoneClass: 'map-zone map-zone--low',
    pillClass: 'bg-zone-safe text-white',
  },
};

/**
 * Default Barangay 1 (Poblacion, Bacacay) hazard zones derived from the official
 * Flood Susceptibility, Lahar Susceptibility, and Storm Surge maps.
 */
export const DEFAULT_HAZARD_ZONES: readonly HazardLandZone[] = [
  {
    id: 'default-flood-purok1',
    name: 'Purok 1 Flood Channel (Very High)',
    hazardType: 'flood',
    riskLevel: 'very-high',
    description:
      'Very High Susceptibility to Flooding — Usually flooded for several hours during heavy rains along active river channels and low-lying strips.',
    polygon: [
      [13.2966, 123.7924],
      [13.2965, 123.7937],
      [13.2951, 123.7933],
      [13.2952, 123.7920],
    ],
    active: true,
    isDefault: true,
  },
  {
    id: 'default-flood-purok2',
    name: 'Purok 2 Coastal Flood Zone (High)',
    hazardType: 'flood',
    riskLevel: 'high',
    description:
      'High Susceptibility to Flooding — Coastal residential zone around Barangay Hall and Basketball Court prone to prolonged rain inundation.',
    polygon: [
      [13.2969, 123.7937],
      [13.2966, 123.7966],
      [13.2952, 123.7963],
      [13.2953, 123.7934],
    ],
    active: true,
    isDefault: true,
  },
  {
    id: 'default-flood-central',
    name: 'Central Barangay 1 & 3 Moderate Flood Belt',
    hazardType: 'flood',
    riskLevel: 'moderate',
    description:
      'Moderate Susceptibility to Flooding — Areas inundated with less than 1.0 meter flood height during prolonged heavy rainfall.',
    polygon: [
      [13.2955, 123.7889],
      [13.2952, 123.7965],
      [13.2939, 123.7959],
      [13.2941, 123.7892],
    ],
    active: true,
    isDefault: true,
  },
  {
    id: 'default-lahar-purok1',
    name: 'Purok 1 Lahar Flow Corridor (Highly Prone)',
    hazardType: 'lahar',
    riskLevel: 'very-high',
    description:
      'This zone is highly susceptible to lahar flow during volcanic eruptions or intense rainfall (Barangay 1 Lahar Susceptibility Map).',
    polygon: [
      [13.2967, 123.7925],
      [13.2966, 123.7935],
      [13.2950, 123.7931],
      [13.2951, 123.7921],
    ],
    active: true,
    isDefault: true,
  },
  {
    id: 'default-lahar-purok2',
    name: 'Purok 2 & Central Poblacion Lahar Zone (Moderate)',
    hazardType: 'lahar',
    riskLevel: 'moderate',
    description:
      'This zone is moderately prone to lahar; hazard limits are approximated from historical medium-scale volcanic eruptions.',
    polygon: [
      [13.2965, 123.7936],
      [13.2962, 123.7962],
      [13.2935, 123.7956],
      [13.2937, 123.7920],
    ],
    active: true,
    isDefault: true,
  },
  {
    id: 'default-surge-5m',
    name: 'Barangay 1 Shoreline (Storm Surge <= 5m)',
    hazardType: 'storm-surge',
    riskLevel: 'very-high',
    description:
      'Within 5 meters elevation above sea level — Immediate danger of life-threatening coastal inundation within 48 hours of a storm surge warning.',
    polygon: [
      [13.2971, 123.7892],
      [13.2970, 123.7968],
      [13.2962, 123.7966],
      [13.2963, 123.7891],
    ],
    active: true,
    isDefault: true,
  },
  {
    id: 'default-surge-7m',
    name: 'Purok 1–3 Inundation Band (Storm Surge <= 7m)',
    hazardType: 'storm-surge',
    riskLevel: 'moderate',
    description:
      'Within 7 meters elevation above sea level — Households in this coastal band should prepare for rising water moving inland.',
    polygon: [
      [13.2963, 123.7891],
      [13.2962, 123.7966],
      [13.2943, 123.7960],
      [13.2945, 123.7893],
    ],
    active: true,
    isDefault: true,
  },
];

export interface OfficialHazardMapMeta {
  id: 'flood' | 'lahar' | 'storm-surge';
  title: string;
  subtitle: string;
  image: string;
  publishedBy: string;
  date: string;
  source: string;
  legend: readonly { label: string; swatchClass: string }[];
}

export const OFFICIAL_HAZARD_MAPS: readonly OfficialHazardMapMeta[] = [
  {
    id: 'flood',
    title: 'Barangay 1 Flood Susceptibility Map',
    subtitle: 'Municipality of Bacacay · Barangay 1 (Scale 1:3600 · WGS 1984)',
    image: '/hazard-maps/flood-susceptibility.jpg',
    publishedBy: 'Barangay Council of Barangay 1',
    date: 'October 21, 2024',
    source: 'MDRRMO, NAMRIA & PHIVOLCS 2018',
    legend: [
      { label: 'Very High Susceptibility to Flooding', swatchClass: 'bg-red-500' },
      { label: 'High Susceptibility to Flooding', swatchClass: 'bg-rose-300' },
      { label: 'Moderate Susceptibility to Flooding', swatchClass: 'bg-purple-500' },
      { label: 'Low Susceptibility to Flooding', swatchClass: 'bg-lime-300' },
    ],
  },
  {
    id: 'lahar',
    title: 'Barangay 1 Lahar Susceptibility Map',
    subtitle: 'Municipality of Bacacay · Barangay 1 (Scale 1:3600 · WGS 1984)',
    image: '/hazard-maps/lahar-susceptibility.jpg',
    publishedBy: 'Barangay Council of Barangay 1',
    date: 'October 21, 2024',
    source: 'MDRRMO, NAMRIA & PHIVOLCS 2018',
    legend: [
      { label: 'Areas Highly Prone to Lahar', swatchClass: 'bg-red-400' },
      { label: 'Areas Moderately Prone to Lahar', swatchClass: 'bg-purple-300' },
      { label: 'Areas Least Prone to Lahar', swatchClass: 'bg-lime-200' },
    ],
  },
  {
    id: 'storm-surge',
    title: 'Barangay 1 Storm Surge Map',
    subtitle: 'Municipality of Bacacay · Barangay 1 (Scale 1:3600 · WGS 1984)',
    image: '/hazard-maps/storm-surge.jpg',
    publishedBy: 'Barangay Council of Barangay 1',
    date: 'October 21, 2024',
    source: 'MDRRMO, NAMRIA & PHIVOLCS 2018',
    legend: [
      { label: 'Within 5 meters elevation above sea level', swatchClass: 'bg-orange-200' },
      { label: 'Within 7 meters elevation above sea level', swatchClass: 'bg-purple-500' },
    ],
  },
];
