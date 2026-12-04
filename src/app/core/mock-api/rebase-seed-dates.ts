import { Task } from '../../models/task.model';

const MS_PER_DAY = 86_400_000;

/** `YYYY-MM-DD`, the format of `Task.dueDate`. */
const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Calendar days from the day `from` falls on to the day `to` falls on, both read in local time
 * (negative when `to` is earlier). Counting calendar days instead of dividing a millisecond
 * difference by 24 hours keeps the answer exact across a daylight-saving change, when a day is 23
 * or 25 hours long.
 */
export function calendarDaysBetween(from: Date, to: Date): number {
  const dayNumber = (date: Date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  return (dayNumber(to) - dayNumber(from)) / MS_PER_DAY;
}

/**
 * Moves a date-only string (`YYYY-MM-DD`) by whole days. It is plain calendar arithmetic with no
 * time zone involved, so the result cannot flip a day for users west or east of UTC. A value that
 * is not date-only is returned as it came.
 */
export function addDaysToDateOnly(value: string, days: number): string {
  const match = DATE_ONLY.exec(value);
  if (!match) {
    return value;
  }
  const [, year, month, day] = match;
  return new Date(Date.UTC(Number(year), Number(month) - 1, Number(day) + days))
    .toISOString()
    .slice(0, 10);
}

/**
 * Moves an ISO timestamp by whole calendar days in local time, so the time of day on the wall
 * clock stays the same even when a daylight-saving change lies in between. A value that is not a
 * valid timestamp is returned as it came.
 */
export function addDaysToTimestamp(value: string, days: number): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  date.setDate(date.getDate() + days);
  return date.toISOString();
}

/**
 * Shifts the dates of seeded tasks so the data looks as fresh as when it was generated.
 *
 * The brief's `tasks.json` is a snapshot: its "due in 2 days" and "completed today" were true on
 * `seededAt` only. Every date moves forward by the number of calendar days between `seededAt` and
 * `today`, so each task keeps its distance to "today" (an overdue task stays overdue by the same
 * number of days, a task completed on the seeding day is completed today).
 *
 * Moves `dueDate`, `createdAt`, `updatedAt` and, when present, `completedAt`. Returns copies and
 * leaves the input alone. When `seededAt` is not a valid timestamp the dates are left as they are.
 *
 * @param tasks The seeded tasks.
 * @param seededAt When the seed was generated, e.g. `meta.lastUpdated` of `tasks.json`.
 * @param today The reference "now", injectable so tests do not depend on the real clock.
 */
export function rebaseTasks(tasks: readonly Task[], seededAt: string, today = new Date()): Task[] {
  const seededOn = new Date(seededAt);
  const days = Number.isNaN(seededOn.getTime()) ? 0 : calendarDaysBetween(seededOn, today);

  return tasks.map((task) => {
    const copy = structuredClone(task);
    if (days === 0) {
      return copy;
    }
    copy.dueDate = addDaysToDateOnly(task.dueDate, days);
    copy.createdAt = addDaysToTimestamp(task.createdAt, days);
    copy.updatedAt = addDaysToTimestamp(task.updatedAt, days);
    if (task.completedAt !== undefined) {
      copy.completedAt = addDaysToTimestamp(task.completedAt, days);
    }
    return copy;
  });
}
