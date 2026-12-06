const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const formatters = new Map<string, Intl.RelativeTimeFormat>();

/**
 * How long ago `at` was, worded in `lang`: "now", "5 minutes ago", "yesterday", "قبل ٣ ساعات".
 * Under a minute reads as "now"; the unit grows to minutes, hours and then days.
 *
 * @param at ISO timestamp.
 * @param now The reference moment, passed in so the wording is deterministic in tests.
 */
export function relativeTime(at: string, now: Date, lang: string): string {
  let formatter = formatters.get(lang);
  if (!formatter) {
    formatter = new Intl.RelativeTimeFormat(lang, { numeric: 'auto' });
    formatters.set(lang, formatter);
  }
  // A clock that is slightly behind must not produce "in 2 seconds".
  const seconds = Math.max(0, Math.round((now.getTime() - new Date(at).getTime()) / 1000));
  if (seconds < MINUTE) {
    return formatter.format(0, 'second');
  }
  if (seconds < HOUR) {
    return formatter.format(-Math.floor(seconds / MINUTE), 'minute');
  }
  if (seconds < DAY) {
    return formatter.format(-Math.floor(seconds / HOUR), 'hour');
  }
  return formatter.format(-Math.floor(seconds / DAY), 'day');
}

/**
 * How many of `events` (newest first) came after the one with id `lastSeenId`. Every event is new
 * when nothing has been seen yet, or when the seen one is no longer in the list (it fell off the
 * end of a capped log, or the log was emptied by a reset and has filled up again).
 */
export function countUnread(
  events: readonly { readonly id: string }[],
  lastSeenId: string | null,
): number {
  if (lastSeenId === null) {
    return events.length;
  }
  const index = events.findIndex((event) => event.id === lastSeenId);
  return index === -1 ? events.length : index;
}
