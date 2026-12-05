import { Injectable, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { debounceTime, map } from 'rxjs';

/** How long typing has to pause before the search is applied. */
export const SEARCH_DEBOUNCE_MS = 250;

/**
 * The text in the header's search box, shared with whatever filters by it.
 *
 * The header writes {@link query} on every keystroke; the task filters read
 * {@link debouncedQuery}, so a burst of typing filters the list once and not once per letter.
 *
 * It is a root service of its own, and not part of the task store, because the search box lives in
 * the app shell and the list that it filters lives in a feature: both depend on this one, and
 * neither depends on the other.
 */
@Injectable({ providedIn: 'root' })
export class SearchStore {
  /** What the box shows right now. Changes with every keystroke: bind the input to this one. */
  readonly query = signal('');

  /**
   * {@link query} without the spaces around it, once it has stayed the same for
   * {@link SEARCH_DEBOUNCE_MS}. Filter on this one.
   */
  readonly debouncedQuery = toSignal(
    toObservable(this.query).pipe(
      debounceTime(SEARCH_DEBOUNCE_MS),
      map((query) => query.trim()),
    ),
    { initialValue: '' },
  );

  /** Empties the box. The filters follow after the same pause as for any other change. */
  clear(): void {
    this.query.set('');
  }
}
