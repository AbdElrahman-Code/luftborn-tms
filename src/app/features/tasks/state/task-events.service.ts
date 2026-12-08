import { effect, inject, Injectable, signal, untracked } from '@angular/core';

import { ActivityEntry, ActivityFeed, ActivityType } from '@core/state/activity-feed';
import { DemoData } from '@core/state/demo-data';
import { NOW } from '@shared/utils/clock';
import { TaskGateway } from '../data/task-gateway';
import { Task, TaskStatus } from '../domain/task';
import { seedEvents } from '../domain/task-history';

export type TaskEventType = ActivityType;

/** One thing that happened to a task, as the activity feed shows it. */
export interface TaskEvent extends ActivityEntry {
  /** Unique within the session. */
  readonly id: string;
  readonly type: TaskEventType;
  readonly taskId: string;
  /** The task's title when the event happened; it stays readable after the task is deleted. */
  readonly title: string;
  /** ISO timestamp. */
  readonly at: string;
  /** For `moved`: the state the task left. */
  readonly from?: TaskStatus;
  /** For `moved`: the state the task entered. */
  readonly to?: TaskStatus;
  /**
   * Set on the history that the tasks' timestamps tell, as opposed to what was recorded as it
   * happened. It was there before the user could watch, so it is not news.
   */
  readonly seeded?: boolean;
}

/** The feed never grows beyond this many entries. */
export const MAX_TASK_EVENTS = 50;

/**
 * The log of domain events, newest first and capped at {@link MAX_TASK_EVENTS}.
 *
 * The task store records into it once the server has confirmed a change; the activity drawer only
 * reads {@link TaskEventsService.events}, through the {@link ActivityFeed} port that
 * `provideTasks()` binds to this service.
 *
 * The log does not start empty: once the first list of tasks has arrived it is seeded with the
 * history their timestamps tell (see {@link seedEvents}), flagged as `seeded` so that the bell does
 * not count it as news. It reads the list from the gateway itself, so the drawer has its history on
 * every page and not only where the store is open. What happens afterwards is recorded in front of
 * it. The events themselves live in memory: a refresh seeds a new log from the stored tasks, and
 * "Reset demo data" starts it over from the restored ones.
 */
@Injectable({ providedIn: 'root' })
export class TaskEventsService extends ActivityFeed {
  private readonly gateway = inject(TaskGateway);
  private readonly now = inject(NOW);
  private readonly log = signal<readonly TaskEvent[]>([]);
  /** The log is waiting for the list of tasks to seed it: at the start, and after a reset. */
  private readonly awaitingHistory = signal(true);
  private sequence = 0;

  /** Newest first. */
  override readonly events = this.log.asReadonly();

  constructor() {
    super();
    inject(DemoData, { optional: true })?.onReset(() => this.startOver());

    effect(() => {
      const { tasks } = this.gateway;
      // A list that is being refreshed is still the one from before the refresh, so wait for it.
      if (this.awaitingHistory() && tasks.loaded() && !tasks.isLoading()) {
        const list = tasks.value();
        untracked(() => this.seed(list));
      }
    });
  }

  /** Adds an event stamped with a fresh id and the current time, and returns it. */
  record(event: Omit<TaskEvent, 'id' | 'at' | 'seeded'>): TaskEvent {
    this.sequence += 1;
    const entry: TaskEvent = {
      ...event,
      id: `event-${this.sequence}`,
      at: this.now().toISOString(),
    };
    this.log.update((events) => [entry, ...events].slice(0, MAX_TASK_EVENTS));
    return entry;
  }

  /** Empties the log. The history is not seeded again: it comes only at the start and on a reset. */
  clear(): void {
    this.log.set([]);
  }

  /**
   * "Reset demo data": the log is emptied at once and seeded again from the restored tasks.
   *
   * The gateway is asked for them here as well, since this service has made it exist on every page,
   * and nothing else reloads it when no page of the feature is open. The store asks too; a refresh
   * that is already under way ignores the second request.
   */
  private startOver(): void {
    this.clear();
    this.awaitingHistory.set(true);
    this.gateway.tasks.reload();
  }

  /**
   * Puts the history of `tasks` behind what has been recorded so far (which is newer, whatever the
   * tasks' timestamps say) and under the cap. A task that the log already knows from a live event
   * is left out, so that the same thing is not told twice.
   */
  private seed(tasks: readonly Task[]): void {
    this.awaitingHistory.set(false);
    const known = new Set(this.log().map((event) => event.taskId));
    const history = seedEvents(tasks.filter((task) => !known.has(task.id))).map(
      (event): TaskEvent => ({ ...event, seeded: true }),
    );
    this.log.update((events) => [...events, ...history].slice(0, MAX_TASK_EVENTS));
  }
}
