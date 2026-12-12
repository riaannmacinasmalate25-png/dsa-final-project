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

/** One person in a registration: only what the counts need (age comes from the birthday). */
export interface RegistrationPerson {
  /** yyyy-mm-dd */
  birthday: string;
  /** Sector ids: child and senior (from the birthday), pwd, pregnant. */
  sectors: string[];
  /** A disability type name, read by the server only when pwd is ticked. */
  disabilityType?: string;
}

/** What one registration added to the totals. */
export interface RegistrationCount {
  people: number;
  seniorCitizens: number;
  pwdCount: number;
  infantsAndMinors: number;
  pregnantWomen: number;
}

/**
 * Adds a new household (the account holder and each member) to the barangay counts. The email only
 * stops the same account being counted twice (the backend keeps a hash, not the address); a repeat
 * answers 409.
 */
export const countRegistration = (email: string, people: RegistrationPerson[]) =>
  apiFetch<RegistrationCount>('/demographics/registrations', {
    method: 'POST',
    body: JSON.stringify({ email, people }),
  });

export { describeApiError } from './api';
