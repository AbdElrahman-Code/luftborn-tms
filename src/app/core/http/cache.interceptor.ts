import { HttpInterceptorFn, HttpRequest, HttpResponse } from '@angular/common/http';
import { inject, InjectionToken } from '@angular/core';
import { of, tap } from 'rxjs';

/** How long a cached GET response stays fresh. */
export const CACHE_TTL_MS = 60_000;

export interface CacheEntry {
  response: HttpResponse<unknown>;
  /** `Date.now()` value from which the entry counts as stale. */
  expiresAt: number;
}

/**
 * The GET cache, keyed by request URL including the query string. It is a DI token (rather than a
 * module-level constant) so each test gets its own, and so "Reset demo data" can clear it.
 */
export const HTTP_CACHE = new InjectionToken<Map<string, CacheEntry>>('HTTP_CACHE', {
  providedIn: 'root',
  factory: () => new Map<string, CacheEntry>(),
});

/**
 * Caches successful GET responses for {@link CACHE_TTL_MS}.
 *
 * - A hit is answered without touching the backend; a miss or a stale entry goes through.
 * - Failures are never cached.
 * - Concurrent identical GETs are not coalesced: each one reaches the backend until the first
 *   answer lands.
 * - The cached body is shared by reference, so consumers must treat it as read-only.
 * - Other methods are not cached; once one succeeds, {@link invalidateFor} runs.
 */
export const cacheInterceptor: HttpInterceptorFn = (req, next) => {
  const cache = inject(HTTP_CACHE);

  if (req.method !== 'GET') {
    return next(req).pipe(
      tap((event) => {
        if (event instanceof HttpResponse) {
          invalidateFor(req, cache);
        }
      }),
    );
  }

  const now = Date.now();
  const hit = cache.get(req.urlWithParams);
  if (hit && hit.expiresAt > now) {
    return of(hit.response);
  }

  evictExpired(cache, now);
  return next(req).pipe(
    tap((event) => {
      if (event instanceof HttpResponse) {
        cache.set(req.urlWithParams, { response: event, expiresAt: Date.now() + CACHE_TTL_MS });
      }
    }),
  );
};

/** Keeps the map from growing with URLs that will never be requested again. */
function evictExpired(cache: Map<string, CacheEntry>, now: number): void {
  for (const [key, entry] of cache) {
    if (entry.expiresAt <= now) {
      cache.delete(key);
    }
  }
}

/**
 * The REST resource a URL addresses: the first path segment after `api/`.
 * `api/tasks/task-001?x=1` → `tasks`; absolute URLs work too. `null` if the URL is not an API URL.
 */
export function resourceOf(url: string): string | null {
  const match = /(?:^|\/)api\/([^/?#]+)/.exec(url);
  return match ? match[1] : null;
}

/**
 * Drops the cached entries that a successful mutation has made stale.
 *
 * Intended rule: a POST, PUT, PATCH or DELETE clears every cached GET of the same resource, so the
 * next read refetches. For example, `PATCH api/tasks/task-001` must clear both the list
 * (`api/tasks`, possibly with a query string) and the detail (`api/tasks/task-001`), and must leave
 * unrelated resources such as `api/users` cached. The resource is the path segment that follows the
 * API base (`tasks`).
 *
 * It runs after the server answered successfully, never before: invalidating earlier would let a
 * GET that races with the mutation put the pre-mutation state straight back into the cache.
 *
 * @param req The mutating request (never a GET).
 * @param cache The shared GET cache; keys are request URLs including the query string.
 */
export function invalidateFor(req: HttpRequest<unknown>, cache: Map<string, CacheEntry>): void {
  const resource = resourceOf(req.url);

  if (resource === null) {
    // We cannot tell what this request changed, so the only safe choice is to forget everything.
    // A slower next read beats showing stale data.
    cache.clear();
    return;
  }

  for (const key of [...cache.keys()]) {
    if (resourceOf(key) === resource) {
      cache.delete(key);
    }
  }
}
