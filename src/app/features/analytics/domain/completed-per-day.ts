import type { StatusKey } from './task-counts';

/** One calendar day and how many tasks were finished on it. */
export interface DayCount {
  /** Local midnight of the day. */
  readonly date: Date;
  readonly count: number;
}

/** What is read of a task: whether it is done, and when it was finished. */
export interface CompletionRecord {
  readonly status: StatusKey;
  /** ISO timestamp, set while the task is done. */
  readonly completedAt?: string;
}

/** Identifies a local calendar day. Months are 0-based; the key is only compared, never shown. */
function dayKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

/**
 * How many tasks were finished on each of the last `days` days, oldest first, the last one being
 * `today`. A task is placed on the day it was finished in local time, so one done at 23:30 counts
 * for that evening wherever the user is. Only tasks that are done and have a readable `completedAt`
 * count: a task that was reopened can still carry its old timestamp.
 *
 * @param today The reference "now"; injectable so tests do not depend on the real clock.
 */
export function completedPerDay(
  tasks: readonly CompletionRecord[],
  today: Date,
  days = 7,
): readonly DayCount[] {
  const finishedPerDay = new Map<string, number>();
  for (const { status, completedAt } of tasks) {
    if (status !== 'done' || completedAt === undefined) {
      continue;
    }
    const finished = new Date(completedAt);
    if (!Number.isNaN(finished.getTime())) {
      const key = dayKey(finished);
      finishedPerDay.set(key, (finishedPerDay.get(key) ?? 0) + 1);
    }
  }

  return Array.from({ length: days }, (_, index) => {
    // Built from calendar parts, so a daylight-saving change cannot skip or repeat a day.
    const date = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() - (days - 1 - index),
    );
    return { date, count: finishedPerDay.get(dayKey(date)) ?? 0 };
  });
}
