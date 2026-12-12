/** Every date in the interface reads MM/DD/YYYY (04/09/2026). Values sent to the server stay ISO. */

const pad = (value: number) => String(value).padStart(2, '0');

/** A yyyy-mm-dd string is a calendar date, so it is read as written and never shifted by the time zone. */
function toDate(value: string | number | Date | null | undefined): Date | null {
  if (value === null || value === undefined || value === '') return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value === 'string') {
    const day = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (day) return new Date(Number(day[1]), Number(day[2]) - 1, Number(day[3]));
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** "04/09/2026", or "—" when there is no valid date. */
export function formatDate(value: string | number | Date | null | undefined): string {
  const date = toDate(value);
  return date ? `${pad(date.getMonth() + 1)}/${pad(date.getDate())}/${date.getFullYear()}` : '—';
}

/** "04/09/2026 02:15 PM", or "—" when there is no valid date. */
export function formatDateTime(value: string | number | Date | null | undefined): string {
  const date = toDate(value);
  if (!date) return '—';
  const hours = date.getHours();
  return `${formatDate(date)} ${pad(hours % 12 === 0 ? 12 : hours % 12)}:${pad(date.getMinutes())} ${hours < 12 ? 'AM' : 'PM'}`;
}
