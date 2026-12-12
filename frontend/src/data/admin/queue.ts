import pwdIdImage from '../../assets/admin/queue/id-pwd.png';
import seniorIdImage from '../../assets/admin/queue/id-senior.png';

/** Mock data for the Admin Queue page, Relief Goods Distribution (Figma 895:5101 and 1771:9323). */

export type QueuePriority = 'high' | 'mid' | 'low';
export type ClaimStatus = 'claimed' | 'unclaimed';

export interface HouseholdRequest {
  id: number;
  referenceNo: string;
  representative: string;
  /** Name parts from the request form (Household Distribution Details). Older rows may lack them. */
  firstName?: string;
  middleInitial?: string;
  lastName?: string;
  /** Relief batch the request belongs to. */
  batchNumber?: number;
  /** Raw distribution date ("2026-12-10") for short labels; null when not set. */
  scheduleIso?: string | null;
  age?: number | null;
  /** People in the household, the head included. */
  householdSize?: number | null;
  priority: QueuePriority;
  queueNo: string;
  /** Submission date and time (local), ISO without zone. */
  submittedAt: string;
  /** Distribution day and time slot, shown on two lines. */
  distributionDate: string;
  distributionSlot: string;
  status: ClaimStatus;
  /** Household Details popup (Figma 1851:22089). */
  contact: string;
  address: string;
  vulnerabilities: readonly Vulnerability[];
  /** The inventory bundle of the household's batch, and what is in it. */
  packageName?: string | null;
  packageContents?: string | null;
  /** Uploaded IDs from the backend. Sample rows leave this out and use VULNERABILITY_DOCUMENTS. */
  documents?: readonly UploadedDocument[];
  /** Family members besides the head (mobile Household Details, Figma 2577:27681). The backend does not send these yet. */
  members?: readonly HouseholdMember[];
}

export interface HouseholdMember {
  name: string;
  /** "1956-09-20"; null when not recorded. */
  birthday: string | null;
  age: number | null;
  vulnerability: Vulnerability | null;
}

export type Vulnerability = 'senior' | 'pwd' | 'single-parent' | 'pregnant' | 'children';

export interface UploadedDocument {
  name: string;
  /** Image URL. For a PDF this is the file's URL and isPdf is true. */
  image: string;
  size: string;
  /** Set for files uploaded through the request form (served by the backend). */
  isPdf?: boolean;
  /** True for live uploads: shown as "Uploaded" rather than "Verified". */
  live?: boolean;
}

/** The ID uploaded for each declared vulnerability (Figma 1887:11245). */
export const VULNERABILITY_DOCUMENTS: Partial<Record<Vulnerability, UploadedDocument>> = {
  senior: { name: 'Senior Citizen ID', image: seniorIdImage, size: '420 KB' },
  pwd: { name: 'PWD ID', image: pwdIdImage, size: '490 KB' },
};
