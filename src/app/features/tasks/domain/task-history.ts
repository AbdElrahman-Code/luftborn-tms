import { Task, TaskStatus } from './task';

/** What a task's own timestamps can tell about its past. */
export type HistoryEventType = 'created' | 'updated' | 'moved';

/** One thing that happened to a task before this session, as the activity feed words it. */
export interface HistoryEvent {
  /** Built from the task and the kind of event, so the same task always gives the same ids. */
  readonly id: string;
  readonly type: HistoryEventType;
  readonly taskId: string;
  readonly title: string;
  /** The task's own timestamp for the event, as it came. */
  readonly at: string;
  /** For `moved`: where the task is assumed to have come from, see {@link COMPLETED_FROM}. */
  readonly from?: TaskStatus;
  /** For `moved`: always `done`; `completedAt` is the only move that leaves a timestamp. */
  readonly to?: TaskStatus;
}

/**
 * The state a done task is said to have left. The timestamps do not record where it was before, so
 * this is the board's flow: a task is worked on before it is finished.
 */
const COMPLETED_FROM: TaskStatus = 'in_progress';

/** What came later in a task's life is newer when two events share an instant. */
const LIFE_ORDER: Readonly<Record<HistoryEventType, number>> = { created: 0, updated: 1, moved: 2 };

/** A timestamp the way the task carries it, with the instant it stands for. */
interface Stamp {
  readonly at: string;
  readonly time: number;
}

function stampOf(value: string | undefined): Stamp | undefined {
  if (value === undefined) {
    return undefined;
  }
  const time = Date.parse(value);
  return Number.isNaN(time) ? undefined : { at: value, time };
}

/**
 * The history that the tasks' timestamps tell, newest first: the feed's first entries when the app
 * has not seen anything happen yet (PLAN: "seeded from createdAt/updatedAt/completedAt").
 *
 * - `created` from `createdAt`;
 * - `moved` to Done from `completedAt`, for a task that is done and finished after it was created.
 *   One that was created already done never moved, and one that is not done any more is not
 *   described by the stamp it kept;
 * - `updated` from `updatedAt`, when that is later than `createdAt`. The update that completed a
 *   task carries the same instant as `completedAt` and is the move, not a second event.
 *
 * A timestamp that cannot be read leaves out its event and nothing else. Ties between events at
 * the same instant keep the order of a task's life, newest step first, then the order of `tasks`.
 */
export function seedEvents(tasks: readonly Task[]): readonly HistoryEvent[] {
  const entries: { readonly event: HistoryEvent; readonly time: number }[] = [];

  for (const task of tasks) {
    const created = stampOf(task.createdAt);
    const updated = stampOf(task.updatedAt);
    const completed = task.status === 'done' ? stampOf(task.completedAt) : undefined;
    const subject = { taskId: task.id, title: task.title };

    if (created) {
      const { at, time } = created;
      entries.push({
        time,
        event: { ...subject, id: `seed-created-${task.id}`, type: 'created', at },
      });
    }

    const moved = completed !== undefined && (!created || completed.time > created.time);
    if (moved) {
      const { at, time } = completed;
      entries.push({
        time,
        event: {
          ...subject,
          id: `seed-moved-${task.id}`,
          type: 'moved',
          at,
          from: COMPLETED_FROM,
          to: 'done',
        },
      });
    }

    if (
      created &&
      updated &&
      updated.time > created.time &&
      !(moved && updated.time === completed?.time)
    ) {
      const { at, time } = updated;
      entries.push({
        time,
        event: { ...subject, id: `seed-updated-${task.id}`, type: 'updated', at },
      });
    }
  }

  return entries
    .sort((a, b) => b.time - a.time || LIFE_ORDER[b.event.type] - LIFE_ORDER[a.event.type])
    .map(({ event }) => event);
}
