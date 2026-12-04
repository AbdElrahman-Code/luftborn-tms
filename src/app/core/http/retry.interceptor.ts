import { HttpInterceptorFn } from '@angular/common/http';
import { retry, throwError, timer } from 'rxjs';

import { readHttpFailure } from './app-error';

/** How many times a failed GET is sent again before the error is surfaced. */
export const MAX_RETRIES = 2;

/** Delay before the first retry; it doubles for each further one (300 ms, then 600 ms). */
export const RETRY_BASE_DELAY_MS = 300;

/** A lost connection (status 0) or a server fault (5xx) can heal; a 4xx never will on its own. */
export function isRetryable(error: unknown): boolean {
  const status = readHttpFailure(error)?.status;
  return status !== undefined && (status === 0 || status >= 500);
}

/**
 * Retries failed GET requests with exponential backoff, for transient failures only.
 *
 * Only GET is retried: it is idempotent, whereas replaying a POST could create a task twice.
 */
export const retryInterceptor: HttpInterceptorFn = (req, next) => {
  if (req.method !== 'GET') {
    return next(req);
  }

  return next(req).pipe(
    retry({
      count: MAX_RETRIES,
      // `retryCount` is 1 for the first retry. Erroring here ends the retrying with that error.
      delay: (error: unknown, retryCount: number) =>
        isRetryable(error)
          ? timer(RETRY_BASE_DELAY_MS * 2 ** (retryCount - 1))
          : throwError(() => error),
    }),
  );
};
