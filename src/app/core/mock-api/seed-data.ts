import statisticsJson from '../../../../senior-frontend-test/data-fetching/statistics.json';
import tasksJson from '../../../../senior-frontend-test/data-fetching/tasks.json';
import { Assignee, StatisticsResponse, Task, TasksResponse } from '../../models/task.model';

/*
 * The JSON is produced by `senior-frontend-test/data-fetching/generate-data.js` and committed, as
 * the brief requires. TypeScript types JSON structurally (`status: string`), so the cast to the
 * domain types happens once, here, and the rest of the app only sees `Task`.
 */
export const TASKS_SEED = tasksJson as TasksResponse;
export const STATISTICS_SEED = statisticsJson as StatisticsResponse;

/** Distinct assignees in first-seen order. Keyed by id because every task embeds its own copy. */
export function distinctAssignees(tasks: readonly Task[]): Assignee[] {
  const byId = new Map(tasks.map((task): [string, Assignee] => [task.assignee.id, task.assignee]));
  return [...byId.values()];
}

export const USERS_SEED: Assignee[] = distinctAssignees(TASKS_SEED.tasks);
