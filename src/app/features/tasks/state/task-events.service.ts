import { Injectable, signal } from '@angular/core';

import { TaskStatus } from '../domain/task';

export type TaskEventType = 'created' | 'updated' | 'deleted' | 'moved';

/** One thing that happened to a task, as the activity feed shows it. */
export interface TaskEvent {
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
 * The task store records into it once the server has confirmed a change; the activity feed only
 * reads {@link TaskEventsService.events}. It lives in memory, so a refresh starts a new log.
 */
@Injectable({ providedIn: 'root' })
export class TaskEventsService {
  private readonly log = signal<readonly TaskEvent[]>([]);
  private sequence = 0;

  /** Newest first. */
  readonly events = this.log.asReadonly();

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
