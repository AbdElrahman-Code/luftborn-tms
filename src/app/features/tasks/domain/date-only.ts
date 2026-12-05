/**
 * Calendar-date helpers for the `YYYY-MM-DD` strings the API uses for due dates.
 *
 * Everything works in local time. `new Date('2026-12-04')` is midnight UTC, so comparing such an
 * instant with "now" gives a different calendar day for users west of UTC; these helpers build
 * dates from their local year, month and day instead.
 */

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;

/**
 * Parses `YYYY-MM-DD` into local midnight of that day.
 *
 * @returns `undefined` for any other text, and for impossible dates such as `2026-02-31`
 * (`new Date` would silently roll those over to March).
 */
export function parseDateOnly(value: string): Date | undefined {
  const match = DATE_ONLY.exec(value);
  if (!match) {
    return undefined;
  }
  const [year, month, day] = [Number(match[1]), Number(match[2]) - 1, Number(match[3])];
  const date = new Date(2000, 0, 1);
  date.setFullYear(year, month, day);
  return date.getFullYear() === year && date.getMonth() === month && date.getDate() === day
    ? date
    : undefined;
}

/** Formats the local calendar day of `date` as `YYYY-MM-DD`. */
export function formatDateOnly(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Whole calendar days from `from` to `to`, ignoring the time of day. Negative when `to` is the
 * earlier day. Daylight-saving shifts cannot skew it because it counts days, not 24-hour spans.
 */
export function daysBetween(from: Date, to: Date): number {
  const start = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const end = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((end - start) / MS_PER_DAY);
}

/** Whether both dates fall on the same local calendar day. */
export function isSameDay(a: Date, b: Date): boolean {
  return daysBetween(a, b) === 0;
}
