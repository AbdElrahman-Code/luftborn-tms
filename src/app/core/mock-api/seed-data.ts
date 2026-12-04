import statisticsJson from '../../../../senior-frontend-test/data-fetching/statistics.json';
import tasksJson from '../../../../senior-frontend-test/data-fetching/tasks.json';
import { Assignee, StatisticsResponse, Task, TasksResponse } from '../../models/task.model';
import { rebaseTasks } from './rebase-seed-dates';

/*
 * The JSON is produced by `senior-frontend-test/data-fetching/generate-data.js` and committed, as
 * the brief requires. TypeScript types JSON structurally (`status: string`), so the cast to the
 * domain types happens once, here, and the rest of the app only sees `Task`.
 */
export const TASKS_SEED = tasksJson as TasksResponse;
export const STATISTICS_SEED = statisticsJson as StatisticsResponse;

/**
 * Fresh copies of the seeded tasks with their dates moved onto today (see {@link rebaseTasks}), so
 * a reviewer who opens the app long after the data was generated still sees overdue, upcoming and
 * recently completed tasks. Used for the first seed and for "Reset demo data"; tasks that were
 * persisted in localStorage are user data and are never rebased.
 *
 * @param today The reference "now", injectable so tests do not depend on the real clock.
 */
export function createSeedTasks(today = new Date()): Task[] {
  return rebaseTasks(TASKS_SEED.tasks, TASKS_SEED.meta.lastUpdated, today);
}

/** Distinct assignees in first-seen order. Keyed by id because every task embeds its own copy. */
export function distinctAssignees(tasks: readonly Task[]): Assignee[] {
  const byId = new Map(tasks.map((task): [string, Assignee] => [task.assignee.id, task.assignee]));
  return [...byId.values()];
}

export const USERS_SEED: Assignee[] = distinctAssignees(TASKS_SEED.tasks);
