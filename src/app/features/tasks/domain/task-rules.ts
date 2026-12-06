import { Task } from './task';

/** Matches a date-only `YYYY-MM-DD` string and captures its parts. */
const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Whether a task is overdue.
 *
 * Rule: the due date is before today, in the user's local time, AND the task is not done.
 * - A task due today is not overdue; a task that is `done` is never overdue.
 * - The API's `isOverdue` flag is ignored: this is the single source of truth.
 * - `dueDate` is a date-only string (`YYYY-MM-DD`). `new Date('2026-12-04')` is midnight UTC, so
 *   compare calendar days in local time instead of comparing raw instants, or the answer flips
 *   for users west or east of UTC around midnight.
 *
 * @param task Only `dueDate` and `status` are read.
 * @param today The reference "now". Injectable so tests do not depend on the real clock.
 */
export function isOverdue(task: Pick<Task, 'dueDate' | 'status'>, today = new Date()): boolean {
  if (task.status === 'done') {
    return false;
  }

  const match = DATE_ONLY.exec(task.dueDate);
  if (!match) {
    // A missing or malformed date cannot be late; flagging it would be a false alarm.
    return false;
  }

  // Build both dates from calendar parts, so both are local midnight and comparable.
  const [, year, month, day] = match.map(Number);
  const dueDay = new Date(year, month - 1, day);
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());

  return dueDay.getTime() < startOfToday.getTime();
}

/**
 * The shape of the overdue rule. Pure functions that need it take one as an argument (defaulting
 * to `isOverdue`), so a caller, a test for instance, can hand them a different rule.
 */
export type OverduePredicate = (task: Pick<Task, 'dueDate' | 'status'>, today: Date) => boolean;
