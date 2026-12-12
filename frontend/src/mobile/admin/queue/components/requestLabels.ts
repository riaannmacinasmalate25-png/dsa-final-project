import type { HouseholdRequest } from '../../../../data/admin/queue';
import { dateParts } from '../../../../features/admin/queue/requestFilters';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "Batch 1" (Figma wording, no zero padding). */
export const batchName = (batchNumber: number) => `Batch ${batchNumber}`;

/** "Batch 1 • December 10, 2026 • 9:00 AM" from the live fields; leaves out what the request does not have. */
export function scheduleCaption(request: HouseholdRequest): string {
  return [request.batchNumber != null ? batchName(request.batchNumber) : null, request.distributionDate, request.distributionSlot]
    .filter((part): part is string => Boolean(part))
    .join(' • ');
}

/** "Dec 10, 2026" from "2026-12-10", or null when there is no date yet. */
export function shortScheduleDate(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const { y, m, d } = dateParts(iso);
  return y && d ? `${MONTHS[m]} ${d}, ${y}` : null;
}
