import { inject, Injectable, signal } from '@angular/core';
import { InMemoryDbService } from 'angular-in-memory-web-api';

import { HTTP_CACHE } from '@core/http/cache.interceptor';
import { InMemoryDataService } from './in-memory-data.service';

/**
 * "Reset demo data": puts the app back in the state of a first visit.
 *
 * It exists for the demo only, which is why it sits next to the in-memory backend and not in a
 * feature: with a real API there is no such thing as resetting the data from the browser.
 */
@Injectable({ providedIn: 'root' })
export class DemoDataService {
  /** Absent when the app runs without the mock backend, which leaves only the cache to clear. */
  private readonly database = inject(InMemoryDbService, { optional: true });
  private readonly cache = inject(HTTP_CACHE);
  private readonly resets = signal(0);

  /**
   * How many times the data has been reset. Whatever loaded data earlier reads this signal in its
   * request, so that a reset makes it load again; for an `httpResource` that is a dependency of the
   * URL function.
   */
  readonly version = this.resets.asReadonly();

  /**
   * Forgets every change made in this browser and restores the seeded tasks, with their dates moved
   * onto today.
   *
   * The HTTP cache is cleared as well. Otherwise the next list would come from it, for up to a
   * minute, and still show the tasks as they were before the reset.
   */
  reset(): void {
    if (this.database instanceof InMemoryDataService) {
      this.database.resetDb();
    }
    this.cache.clear();
    this.resets.update((count) => count + 1);
  }
}
