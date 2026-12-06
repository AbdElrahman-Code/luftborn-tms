import { inject, Injectable, signal } from '@angular/core';

import { ActivityEntry, ActivityFeed, ActivityType } from '@core/state/activity-feed';
import { DemoData } from '@core/state/demo-data';
import { TaskStatus } from '../domain/task';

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
}

/** The feed never grows beyond this many entries. */
export const MAX_TASK_EVENTS = 50;

/**
 * The session's log of domain events, newest first and capped at {@link MAX_TASK_EVENTS}.
 *
 * The task store records into it once the server has confirmed a change; the activity drawer only
 * reads {@link TaskEventsService.events}, through the {@link ActivityFeed} port that
 * `provideTasks()` binds to this service. It lives in memory, so a refresh starts a new log, and
 * "Reset demo data" empties it.
 */
@Injectable({ providedIn: 'root' })
export class TaskEventsService extends ActivityFeed {
  private readonly log = signal<readonly TaskEvent[]>([]);
  private sequence = 0;

  /** Newest first. */
  override readonly events = this.log.asReadonly();

  constructor() {
    super();
    inject(DemoData, { optional: true })?.onReset(() => this.clear());
  }

  /** Adds an event stamped with a fresh id and the current time, and returns it. */
  record(event: Omit<TaskEvent, 'id' | 'at'>): TaskEvent {
    this.sequence += 1;
    const entry: TaskEvent = {
      ...event,
      id: `event-${this.sequence}`,
      at: new Date().toISOString(),
    };
    this.log.update((events) => [entry, ...events].slice(0, MAX_TASK_EVENTS));
    return entry;
  }

  /** Empties the log. */
  clear(): void {
    this.log.set([]);
  }
}
