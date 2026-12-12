import { apiFetch } from './api';

/** One purok's record, as GET /api/demographics returns it. */
export interface DemographicRecord {
  id: number;
  purokName: string;
  totalPopulation: number;
  seniorCitizens: number;
  pwdCount: number;
  infantsToddlers: number;
  pregnantWomen: number;
  updatedAt: string | null;
  /** Persons with disability by type name (VISUAL, HEARING, ...). */
  disabilityBreakdown: Record<string, number>;
}

/** Body of an update. infantsToddlers is the Infants and Minors count. */
export type DemographicInput = Omit<DemographicRecord, 'id' | 'updatedAt' | 'disabilityBreakdown'>;

/** Barangay-wide totals, as GET /api/demographics/summary returns them. */
interface DemographicSummaryResponse {
  purokCount: number;
  totalPopulation: number;
  seniorCitizens: number;
  pwdCount: number;
  infantsToddlers: number;
  pregnantWomen: number;
  asOf: string | null;
  disabilityBreakdown?: Record<string, number>;
}

export const fetchDemographicSummary = () => apiFetch<DemographicSummaryResponse>('/demographics/summary');

export const fetchDemographicRecords = () => apiFetch<DemographicRecord[]>('/demographics');

/** Saves changes to an existing record. Needs a signed-in admin. */
export const updateDemographicRecord = (id: number, input: DemographicInput) =>
  apiFetch<DemographicRecord>(`/demographics/${id}`, { method: 'PUT', body: JSON.stringify(input) });

export { describeApiError } from './api';
