import { Signal } from '@angular/core';

/** What happened to an item, as the activity drawer words it. */
export type ActivityType = 'created' | 'updated' | 'deleted' | 'moved';

/** One line of the activity drawer. */
export interface ActivityEntry {
  /** Unique within the session. */
  readonly id: string;
  readonly type: ActivityType;
  /** The item's title when it happened; it stays readable after the item is deleted. */
  readonly title: string;
  /** ISO timestamp. */
  readonly at: string;
  /** For `moved`: the status the item left, a key under `activity.status`. */
  readonly from?: string;
  /** For `moved`: the status the item entered, a key under `activity.status`. */
  readonly to?: string;
}

/**
 * The port the activity drawer reads. The shell lives in core and must not know any feature, so
 * the tasks feature implements this (`TaskEventsService`) and binds it in `provideTasks()`.
 * Without a binding the drawer simply shows its empty state.
 */
export abstract class ActivityFeed {
  /** Newest first. */
  abstract readonly events: Signal<readonly ActivityEntry[]>;
}
