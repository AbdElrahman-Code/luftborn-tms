import { StatusFilter, Task } from './task';
import { isOverdue, OverduePredicate } from './task-rules';

/** The four numbers on the dashboard's statistic cards. */
export interface TaskStats {
  readonly total: number;
  readonly completed: number;
  readonly inProgress: number;
  readonly overdue: number;
}

/** How many tasks sit in each workflow state, plus the grand total under `all`. */
export type TaskCounts = Readonly<Record<StatusFilter, number>>;

/** Ids of the tasks the overdue rule flags as of `today`. */
export function overdueTaskIds(
  tasks: readonly Task[],
  today: Date = new Date(),
  overdue: OverduePredicate = isOverdue,
): ReadonlySet<string> {
  return new Set(tasks.filter((task) => overdue(task, today)).map((task) => task.id));
}

/**
 * Statistics computed from the tasks themselves, never taken from the API's `statistics.json`,
 * which contradicts the task list.
 *
 * @param today The reference "now" for the overdue rule; injectable for tests.
 * @param overdue The overdue rule; defaults to the application's `isOverdue`.
 */
export function computeStats(
  tasks: readonly Task[],
  today: Date = new Date(),
  overdue: OverduePredicate = isOverdue,
): TaskStats {
  return {
    total: tasks.length,
    completed: tasks.filter((task) => task.status === 'done').length,
    inProgress: tasks.filter((task) => task.status === 'in_progress').length,
    overdue: overdueTaskIds(tasks, today, overdue).size,
  };
}

/** Per-status task counts, with the total under `all`. */
export function countByStatus(tasks: readonly Task[]): TaskCounts {
  const counts = { all: tasks.length, todo: 0, in_progress: 0, done: 0 };
  for (const task of tasks) {
    counts[task.status] += 1;
  }
  return counts;
}
