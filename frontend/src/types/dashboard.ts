export type DemographicKey = 'population' | 'senior' | 'pwd' | 'pregnant' | 'children';

export interface DemographicStat {
  key: DemographicKey;
  label: string;
  value: number;
}

export interface WeatherReading {
  dateLabel: string;
  temperatureC: number;
  temperatureF: number;
  feelsLikeC: number;
  windKph: number;
  humidityPct: number;
  rainChancePct: number;
  /** Daily max; null when the UV source had no value. */
  uvIndex: number | null;
}

export interface NewsSlide {
  id: string;
  category: string;
  headline: string;
  /** Who published the report, e.g. GMA News; shown to the right of the category and linked to `url`. */
  source?: string;
  url?: string;
  image: string;
}

export type HotlineCategory = 'flood' | 'fire' | 'crime' | 'rescue';

export interface Hotline {
  id: string;
  name: string;
  phone: string;
}

export interface IncidentSummary {
  id: string;
  label: string;
  count: number;
}

export interface EvacuationCenterNearby {
  id: string;
  name: string;
  address: string;
  distanceKm: number;
}

export type MapLayerKey = 'upland' | 'flood' | 'lahar' | 'storm-surge' | 'other-hazards' | 'evacuation';

export type LatLng = [number, number];

export interface MapZone {
  id: string;
  name: string;
  description?: string;
  polygon: LatLng[];
}

export interface MapMarker {
  id: string;
  name: string;
  position: LatLng;
}

export type ForecastIcon = 'rain' | 'cloud' | 'partly' | 'sun';

export interface CurrentConditions {
  dateLabel: string;
  temperatureC: number;
  condition: string;
  feelsLikeC: number;
  highC: number;
  lowC: number;
  windKph: number;
  humidityPct: number;
  rainChancePct: number;
  /** Rain over the last hour, in mm (OpenWeather rain.1h). */
  rainfallMm: number;
  /** Daily max; null when the UV source had no value. */
  uvIndex: number | null;
  updatedAt: string;
}

export interface ForecastDay {
  id: string;
  /** Short label for the 5-day table, e.g. "Today" or "Thu". */
  day: string;
  date: string;
  icon: ForecastIcon;
  condition: string;
  rainChancePct: number;
  highC: number;
  lowC: number;
}

/** compact = the dashboard card, expanded = the Open Barangay Map modal. */
export type MapSize = 'compact' | 'expanded';

/** Relief-goods queue status shown on Main Dashboard - After Typhoon. */
export interface QueueStatus {
  line: string;
  priority: string;
  nowServing: string;
  upNext: string;
}

/** One slice of the barangay population (general population or a priority sector). */
export interface PopulationGroup {
  key: DemographicKey;
  /** Label next to the donut slice. */
  chartLabel: string;
  count: number;
}

/** Copy for one tab of the Demographics panel. */
export interface DemographicView {
  key: DemographicKey;
  tabLabel: string;
  centerLabel: string;
  description: string;
}

/** One card on the Hotlines page. */
export interface HotlineEntry {
  id: string;
  name: string;
  number: string;
  /** Agency logo; omitted where Figma shows an empty circle. */
  logo?: string;
}

export type DisasterHazardType =
  | 'lahar'
  | 'flood'
  | 'storm-surge'
  | 'landslide'
  | 'typhoon'
  | 'earthquake'
  | 'fire';

export type HazardRiskLevel = 'very-high' | 'high' | 'moderate' | 'low';

/** Admin-managed or default disaster hazard land zone displayed on Barangay & Evacuation maps. */
export interface HazardLandZone {
  id: string;
  name: string;
  hazardType: DisasterHazardType;
  riskLevel: HazardRiskLevel;
  description: string;
  polygon: readonly LatLng[];
  active: boolean;
  isDefault?: boolean;
}

export type Amenity = 'water' | 'medical' | 'restroom' | 'bed';

/** Evacuation center on the Evacuation Plans screen. */
export interface EvacuationCenter {
  id: string;
  name: string;
  address: string;
  coverageArea: string;
  coveragePolygon: readonly LatLng[];
  distanceKm: number;
  position: LatLng;
  capacity: number;
  evacuees: number;
  isFull: boolean;
  amenities: readonly Amenity[];
  isCustom?: boolean;
}

export type ImpactLevel = 'high' | 'moderate' | 'low';
export type DisasterType =
  | 'typhoon'
  | 'volcanic-eruption'
  | 'flood'
  | 'earthquake'
  | 'fire'
  | 'landslide';

/** One sourced disaster event shown on the Historical Records screen. */
export interface TyphoonRecord {
  id: string;
  name: string;
  disasterType: DisasterType;
  /** Date as Figma prints it, e.g. "Nov 9, 2025". */
  date: string;
  affectedAreas: string;
  impact?: ImpactLevel;
  image: string;
  hazards?: string;
  description?: string;
  sourceLabel: string;
  sourceUrl: string;
}

export type TicketPriority = 'critical' | 'high' | 'medium' | 'low';
export type TicketStatus =
  | 'pending'
  | 'verified'
  | 'dispatched'
  | 'in_progress'
  | 'resolved'
  | 'closed'
  | 'duplicate'
  | 'rejected';

export interface TicketTimelineItem {
  status: string;
  eventType: string;
  note: string;
  actor: string;
  createdAt: string;
}

export interface TicketEvidenceItem {
  attachmentId: string;
  fileName: string;
  contentType: string;
  fileSizeBytes: number;
  downloadUrl: string;
  uploadedAt: string;
}

/** One card on Incident Report - Track Status. */
export interface IncidentTicket {
  id: string;
  priority: TicketPriority;
  category: string;
  location: string;
  status: TicketStatus;
  summary: string;
  responseUnit: string;
  authoritiesNotified: string;
  dispatchUpdate: string;
  reportedAt: string;
  reportedBy: string;
  /** Responder / admin officer name shown under Assigned Response Unit on tracker. */
  responder?: string;
  weatherSummary?: string;
  queueingNumber?: string;
  slaTarget?: string;
  timeline?: TicketTimelineItem[];
  evidenceFiles?: TicketEvidenceItem[];
}
