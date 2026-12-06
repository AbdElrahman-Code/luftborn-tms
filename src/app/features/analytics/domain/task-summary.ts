import { shareOf, StatusCounts } from './task-counts';

/** The numbers of the summary row above the charts. */
export interface TaskSummary {
  readonly total: number;
  readonly todo: number;
  readonly inProgress: number;
  readonly completed: number;
  /** Everything that is not done yet: to do and in progress. */
  readonly open: number;
  readonly overdue: number;
  /** Done tasks as a fraction of all tasks, from 0 to 1. */
  readonly completionRate: number;
  /** Overdue tasks as a fraction of the open ones, from 0 to 1. */
  readonly overdueShare: number;
}

/**
 * The summary numbers, from the per-status counts and the number of overdue tasks. The overdue
 * rule belongs to the tasks feature, so the count comes in as it is.
 */
export function summarize(counts: StatusCounts, overdue: number): TaskSummary {
  const open = counts.todo + counts.in_progress;
  const total = open + counts.done;

  return {
    total,
    todo: counts.todo,
    inProgress: counts.in_progress,
    completed: counts.done,
    open,
    overdue,
    completionRate: shareOf(counts.done, total),
    overdueShare: shareOf(overdue, open),
  };
}
