import { HttpResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { InMemoryDbService } from 'angular-in-memory-web-api';

import { CacheEntry, HTTP_CACHE } from '@core/http/cache.interceptor';
import { DemoDataService } from './demo-data.service';
import { InMemoryDataService, MOCK_DB_STORAGE_KEY, MockDb } from './in-memory-data.service';
import { createSeedTasks } from './seed-data';

describe('DemoDataService', () => {
  function cacheEntry(): CacheEntry {
    return { response: new HttpResponse({ body: [] }), expiresAt: Date.now() + 60_000 };
  }

  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  describe('with the mock backend', () => {
    let demo: DemoDataService;
    let cache: Map<string, CacheEntry>;
    let db: MockDb;

    beforeEach(() => {
      const backend = new InMemoryDataService();
      db = backend.createDb();
      TestBed.configureTestingModule({
        providers: [{ provide: InMemoryDbService, useValue: backend }],
      });
      demo = TestBed.inject(DemoDataService);
      cache = TestBed.inject(HTTP_CACHE);
    });

    it('brings back the seeded tasks that the user deleted or changed', () => {
      const seeded = createSeedTasks();
      db.tasks.splice(0, 3);
      db.tasks[0] = { ...db.tasks[0], title: 'Changed in the browser' };
      db.tasks.push({ ...seeded[0], id: 'task-999', title: 'Made in the browser' });

      demo.reset();

      expect(db.tasks).toEqual(seeded);
    });

    it('forgets the changes that were saved in localStorage, so a reload shows the seed too', () => {
      localStorage.setItem(MOCK_DB_STORAGE_KEY, JSON.stringify({ tasks: [] }));

      demo.reset();

      expect(localStorage.getItem(MOCK_DB_STORAGE_KEY)).toBeNull();
    });

    it('empties the HTTP cache, which would otherwise serve the old list for a minute', () => {
      cache.set('api/tasks', cacheEntry());
      cache.set('api/tasks/task-001', cacheEntry());
      cache.set('api/users', cacheEntry());

      demo.reset();

      expect(cache.size).toBe(0);
    });

    it('counts the resets, for whatever has to load its data again', () => {
      expect(demo.version()).toBe(0);

      demo.reset();
      expect(demo.version()).toBe(1);

      demo.reset();
      expect(demo.version()).toBe(2);
    });
  });

  describe('without the mock backend', () => {
    it('still clears the cache and counts the reset, and has no database to touch', () => {
      TestBed.configureTestingModule({});
      const demo = TestBed.inject(DemoDataService);
      const cache = TestBed.inject(HTTP_CACHE);
      cache.set('api/tasks', cacheEntry());

      expect(() => demo.reset()).not.toThrow();

      expect(cache.size).toBe(0);
      expect(demo.version()).toBe(1);
    });
  });
});
