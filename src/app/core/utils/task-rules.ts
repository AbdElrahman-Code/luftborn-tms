import { Task } from '../../models/task.model';

/* eslint-disable @typescript-eslint/no-unused-vars -- stub: remove this directive with the TODO */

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
  // TODO(user): implement the rule documented above.
  return false;
}

/* eslint-enable @typescript-eslint/no-unused-vars */
