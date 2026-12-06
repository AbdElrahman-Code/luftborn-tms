import { inject, Injectable } from '@angular/core';
import { InMemoryDbService } from 'angular-in-memory-web-api';

import { HTTP_CACHE } from '@core/http/cache.interceptor';
import { DemoData } from '@core/state/demo-data';
import { InMemoryDataService } from './in-memory-data.service';

/**
 * The demo backend's side of "Reset demo data" (the {@link DemoData} port that core declares):
 * restores the seed in the in-memory database and forgets what this browser saved.
 *
 * It exists for the demo only, which is why it sits next to the in-memory backend: with a real API
 * there is no such thing as resetting the data from the browser. `provideMockApi()` binds the port
 * to it.
 */
@Injectable({ providedIn: 'root' })
export class DemoDataService extends DemoData {
  /** Absent when the app runs without the mock backend, which leaves only the cache to clear. */
  private readonly database = inject(InMemoryDbService, { optional: true });
  private readonly cache = inject(HTTP_CACHE);

  /**
   * Forgets every change made in this browser and restores the seeded tasks, with their dates moved
   * onto today.
   *
   * The HTTP cache is cleared as well. Otherwise the next list would come from it, for up to a
   * minute, and still show the tasks as they were before the reset.
   */
  protected override restore(): void {
    if (this.database instanceof InMemoryDataService) {
      this.database.resetDb();
    }
    this.cache.clear();
  }
}
