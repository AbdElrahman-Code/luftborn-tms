import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { CACHE_TTL_MS, HTTP_CACHE, cacheInterceptor } from './cache.interceptor';

describe('cacheInterceptor', () => {
  let http: HttpClient;
  let backend: HttpTestingController;

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([cacheInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    backend.verify();
    vi.useRealTimers();
  });

  /** Fires a GET and returns the array that collects everything it emits. */
  function get(url: string): unknown[] {
    const emitted: unknown[] = [];
    http.get(url).subscribe((value) => emitted.push(value));
    return emitted;
  }

  describe('GET', () => {
    it('answers a repeated request from the cache within the TTL', () => {
      const first = get('/api/tasks');
      backend.expectOne('/api/tasks').flush([{ id: 'task-001' }]);

      vi.advanceTimersByTime(CACHE_TTL_MS - 1);
      const second = get('/api/tasks');

      backend.expectNone('/api/tasks');
      expect(first).toEqual([[{ id: 'task-001' }]]);
      expect(second).toEqual(first);
    });

    it('goes back to the backend once the TTL has elapsed', () => {
      get('/api/tasks');
      backend.expectOne('/api/tasks').flush(['stale']);

      vi.advanceTimersByTime(CACHE_TTL_MS + 1);
      const refreshed = get('/api/tasks');

      backend.expectOne('/api/tasks').flush(['fresh']);
      expect(refreshed).toEqual([['fresh']]);
    });

    it('starts a new TTL window from the refreshed response', () => {
      get('/api/tasks');
      backend.expectOne('/api/tasks').flush(['first']);
      vi.advanceTimersByTime(CACHE_TTL_MS + 1);
      get('/api/tasks');
      backend.expectOne('/api/tasks').flush(['second']);

      vi.advanceTimersByTime(CACHE_TTL_MS - 1);
      const cached = get('/api/tasks');

      backend.expectNone('/api/tasks');
      expect(cached).toEqual([['second']]);
    });

    it('keys entries on the full URL, query string included', () => {
      get('/api/tasks?status=done');
      get('/api/tasks?status=todo');

      backend.expectOne('/api/tasks?status=done').flush(['done']);
      backend.expectOne('/api/tasks?status=todo').flush(['todo']);
    });

    it('does not cache failed responses', () => {
      http.get('/api/tasks').subscribe({ error: () => undefined });
      backend.expectOne('/api/tasks').flush('boom', { status: 500, statusText: 'Server Error' });

      const retried = get('/api/tasks');

      backend.expectOne('/api/tasks').flush(['ok']);
      expect(retried).toEqual([['ok']]);
    });

    it('evicts expired entries when another request comes in', () => {
      const cache = TestBed.inject(HTTP_CACHE);
      get('/api/tasks');
      backend.expectOne('/api/tasks').flush([]);
      expect([...cache.keys()]).toEqual(['/api/tasks']);

      vi.advanceTimersByTime(CACHE_TTL_MS + 1);
      get('/api/users');
      backend.expectOne('/api/users').flush([]);

      expect([...cache.keys()]).toEqual(['/api/users']);
    });
  });

  describe('non-GET', () => {
    it('passes every request through to the backend and never caches the response', () => {
      http.post('/api/tasks', { title: 'a' }).subscribe();
      backend.expectOne({ method: 'POST', url: '/api/tasks' }).flush({ id: 'task-018' });
      http.post('/api/tasks', { title: 'a' }).subscribe();
      backend.expectOne({ method: 'POST', url: '/api/tasks' }).flush({ id: 'task-019' });

      expect(TestBed.inject(HTTP_CACHE).size).toBe(0);
    });

    it('does not serve a cached GET for a mutation to the same URL', () => {
      get('/api/tasks/task-001');
      backend.expectOne('/api/tasks/task-001').flush({ id: 'task-001' });

      http.delete('/api/tasks/task-001').subscribe();

      backend.expectOne({ method: 'DELETE', url: '/api/tasks/task-001' }).flush(null);
    });
  });

  // TODO(user): fill these in with the invalidateFor implementation. They are todos on purpose:
  // invalidateFor is a stub, so nothing here may assume how it behaves yet.
  describe('invalidateFor', () => {
    it.todo('clears the cached list and detail entries of the mutated resource after a POST');
    it.todo('does the same after a PUT, a PATCH and a DELETE');
    it.todo('leaves cached entries of other resources alone');
    it.todo('is only invoked once the server has answered the mutation successfully');
  });
});
