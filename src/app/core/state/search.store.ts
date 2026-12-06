import { Injectable, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { debounceTime, map } from 'rxjs';

/** How long typing has to pause before the search is applied. */
export const SEARCH_DEBOUNCE_MS = 250;

/**
 * The text in the header's search box, shared with whatever filters by it. It is the one source
 * of truth for the search: the task store reads {@link debouncedQuery} and writes through
 * {@link set} and {@link clear}, so the box and the filters can never disagree.
 *
 * The header writes {@link query} on every keystroke; the filters read {@link debouncedQuery}, so
 * a burst of typing filters the list once and not once per letter.
 *
 * It is a root service of its own, and not part of the task store, because the search box lives in
 * the app shell and the list that it filters lives in a feature: the feature depends on core, and
 * core knows no feature.
 */
@Injectable({ providedIn: 'root' })
export class SearchStore {
  /** What the box shows right now. Changes with every keystroke: bind the input to this one. */
  readonly query = signal('');

  private readonly applied = signal('');

  /**
   * {@link query} without the spaces around it, once it has stayed the same for
   * {@link SEARCH_DEBOUNCE_MS}, or at once after {@link set}. Filter on this one.
   */
  readonly debouncedQuery = this.applied.asReadonly();

  constructor() {
    toObservable(this.query)
      .pipe(
        debounceTime(SEARCH_DEBOUNCE_MS),
        map((query) => query.trim()),
        takeUntilDestroyed(),
      )
      .subscribe((query) => this.applied.set(query));
  }

  /**
   * Puts `query` in the box and applies it at once, without the pause typing gets. For changes
   * that do not come from the keyboard, such as a "Clear filters" button.
   */
  set(query: string): void {
    this.query.set(query);
    this.applied.set(query.trim());
  }

  /** Empties the box, and the filters follow at once. */
  clear(): void {
    this.set('');
  }
}
