import { Signal } from '@angular/core';

/**
 * A read-only, signal-based view of something fetched from a backend. It is the part of Angular's
 * `Resource` the feature needs, minus the traps: `value` never throws, whereas `Resource.value`
 * throws while the resource is in its error state.
 */
export interface ReadResource<T> {
  /** The latest data; the empty default before the first response and after a failed one. */
  readonly value: Signal<T>;

  /** A request is in flight: the first load, a retry after a failure, or a background refresh. */
  readonly isLoading: Signal<boolean>;

  /**
   * True once a response has arrived and no failure is pending. Together with `isLoading` it
   * tells a first load or a retry (nothing to show yet) from a background refresh (data on screen).
   */
  readonly loaded: Signal<boolean>;

  /** Why the latest request failed; `undefined` after a success. */
  readonly error: Signal<Error | undefined>;

  /** Fetches again. Returns `false` when that is not possible right now, e.g. one is running. */
  reload(): boolean;
}
