import type { PurokClaim } from '../../data/mayor/dashboard';
import { buildXlsx, downloadBlob } from '../../lib/xlsx';

/** Tabs of the purok pop-up's claimed / not claimed list. */
export type ClaimFilter = 'all' | 'claimed' | 'unclaimed';

const FILTER_FILE: Record<ClaimFilter, string> = { all: 'all', claimed: 'claimed', unclaimed: 'not-claimed' };

/** Saves the households of one tab (All, Claimed or Not claimed) as an Excel file. Used by desktop and mobile. */
export function downloadClaimsExcel(purok: string, rows: readonly PurokClaim[], filter: ClaimFilter) {
  const sheet = [
    ['Name', 'Reference', 'Household size', 'Status'],
    ...rows.map((row) => [row.name, row.reference, row.householdSize, row.claimed ? 'Claimed' : 'Not claimed']),
  ];
  const slug = purok.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  downloadBlob(buildXlsx(purok, sheet, [28, 14, 16, 14]), `${slug}-relief-${FILTER_FILE[filter]}.xlsx`);
}
