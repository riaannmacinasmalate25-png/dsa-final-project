import type { DemographicKey, DemographicStat, DemographicView, PopulationGroup } from '../types/dashboard';

/**
 * Barangay population as the dashboard shows it. Every number on the cards, the chart and the
 * tiles comes from one of these, so they always agree. Built from the backend's totals by
 * buildDemographicsData, or from SAMPLE_DEMOGRAPHICS when the backend can't be reached.
 */
export interface DemographicsData {
  /** Donut slices. 'population' is the general population (residents outside the priority sectors). */
  groups: readonly PopulationGroup[];
  totalResidents: number;
  priorityResidents: number;
  /** e.g. "December 4, 2026", or null when there are no records yet. */
  asOfLabel: string | null;
}

interface DemographicTotals {
  totalPopulation: number;
  seniorCitizens: number;
  pwdCount: number;
  pregnantWomen: number;
  /** Infants and minors (0-17 years), stored by the backend as infantsToddlers. */
  infantsToddlers: number;
}

const CHART_LABELS: Record<DemographicKey, string> = {
  pregnant: 'Pregnant Women',
  children: 'Infants and Minors',
  pwd: 'Person With Disabilities',
  senior: 'Senior Citizens',
  population: 'General Population',
};

export function formatAsOf(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? null
    : date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

/**
 * Splits the barangay totals into donut slices. The general population is everyone not counted
 * in a priority sector; it can't go below zero even if sectors overlap (e.g. a senior with a disability).
 */
export function buildDemographicsData(totals: DemographicTotals, asOfLabel: string | null): DemographicsData {
  const priority = totals.seniorCitizens + totals.pwdCount + totals.pregnantWomen + totals.infantsToddlers;
  const general = Math.max(0, totals.totalPopulation - priority);
  const counts: Record<DemographicKey, number> = {
    pregnant: totals.pregnantWomen,
    children: totals.infantsToddlers,
    pwd: totals.pwdCount,
    senior: totals.seniorCitizens,
    population: general,
  };
  const groups = (['children', 'pregnant', 'pwd', 'senior', 'population'] as const).map((key) => ({
    key,
    chartLabel: CHART_LABELS[key],
    count: counts[key],
  }));
  return {
    groups,
    totalResidents: groups.reduce((sum, group) => sum + group.count, 0),
    priorityResidents: priority,
    asOfLabel,
  };
}

/** Shown when the backend can't be reached, so the dashboard still renders. */
export const SAMPLE_DEMOGRAPHICS: DemographicsData = buildDemographicsData(
  { totalPopulation: 10324, seniorCitizens: 3473, pwdCount: 3185, pregnantWomen: 569, infantsToddlers: 2140 },
  'December 4, 2026',
);

export function countFor(data: DemographicsData, key: DemographicKey): number {
  return data.groups.find((group) => group.key === key)?.count ?? 0;
}

/** Share of all residents as a number rounded to two decimals (e.g. 24.13). */
export function shareOfResidents(data: DemographicsData, count: number): number {
  return data.totalResidents === 0 ? 0 : Math.round((count / data.totalResidents) * 10000) / 100;
}

/** Share of all residents as text with exactly two decimals (e.g. "24.13%", "30.00%", "0.00%"). */
export function formatShare(data: DemographicsData, count: number): string {
  return `${shareOfResidents(data, count).toFixed(2)}%`;
}

/**
 * Disability types asked for on Registration and Edit Profile when PWD is ticked. They are the categories the
 * Demographics panel's Person With Disability tab describes, and every one of them counts there as PWD.
 */
export const DISABILITY_TYPES = [
  { value: 'physical', label: 'Physical' },
  { value: 'mental', label: 'Mental' },
  { value: 'intellectual', label: 'Intellectual' },
  { value: 'sensory', label: 'Sensory (visual, hearing or speech)' },
] as const;

export type DisabilityType = (typeof DISABILITY_TYPES)[number]['value'];

/** "Persons with physical, mental, intellectual, or sensory impairments.", built from the list above. */
const PWD_DESCRIPTION = `Persons with ${DISABILITY_TYPES.map((type) => type.value)
  .join(', ')
  .replace(/, (?=[^,]*$)/, ', or ')} impairments.`;

/** Tabs of the Demographics panel, in Figma order. */
export const DEMOGRAPHIC_VIEWS: readonly DemographicView[] = [
  {
    key: 'population',
    tabLabel: 'Population',
    centerLabel: 'Total population',
    description: 'Aggregate number of all individuals across both priority and general population groups.',
  },
  {
    key: 'senior',
    tabLabel: 'Senior Citizens',
    centerLabel: 'Senior citizens',
    description: 'Individuals aged 60 years and above eligible for specialized care and support.',
  },
  {
    key: 'pwd',
    tabLabel: 'Person With Disability',
    centerLabel: 'Person with disability',
    description: PWD_DESCRIPTION,
  },
  {
    key: 'pregnant',
    tabLabel: 'Pregnant Women',
    centerLabel: 'Pregnant women',
    description: 'Expectant mothers requiring maternal health monitoring and accessible services.',
  },
  {
    key: 'children',
    tabLabel: 'Infants and Minors',
    centerLabel: 'Infants and minors',
    description: 'Infants, toddlers and minors up to 17 years old who depend on adults for care, feeding and safe evacuation during emergencies.',
  },
];

/** The five cards at the top of the dashboard. Population shows every resident. */
export function demographicStats(data: DemographicsData): DemographicStat[] {
  return DEMOGRAPHIC_VIEWS.map((view) => ({
    key: view.key,
    label: view.tabLabel,
    value: view.key === 'population' ? data.totalResidents : countFor(data, view.key),
  }));
}

export function isDemographicKey(value: string | null): value is DemographicKey {
  return DEMOGRAPHIC_VIEWS.some((view) => view.key === value);
}
