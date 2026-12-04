import { HttpErrorResponse } from '@angular/common/http';

/** What went wrong, coarse enough for the UI to pick a message and an action from. */
export type AppErrorKind =
  | 'network'
  | 'bad_request'
  | 'unauthorized'
  | 'forbidden'
  | 'not_found'
  | 'conflict'
  | 'server'
  | 'unknown';

interface AppErrorInit {
  kind: AppErrorKind;
  status: number;
  message: string;
  url: string | null;
  cause?: unknown;
}

/**
 * The only error type the HTTP layer hands to the rest of the app. UI code branches on `kind`
 * (and maps it to a translation key); `message` is English and meant for logs and developers.
 */
export class AppError extends Error {
  readonly kind: AppErrorKind;
  /** HTTP status, or `0` when no response was received at all. */
  readonly status: number;
  readonly url: string | null;

  constructor({ kind, status, message, url, cause }: AppErrorInit) {
    super(message, { cause });
    this.name = 'AppError';
    this.kind = kind;
    this.status = status;
    this.url = url;
  }

  /** Whether offering a "Retry" action makes sense: the same request may succeed later. */
  get retryable(): boolean {
    return this.kind === 'network' || this.kind === 'server';
  }
}

interface HttpFailure {
  status: number;
  url: string | null;
  body: unknown;
}

/**
 * Reads the failure out of whatever the HTTP stack rejected with.
 *
 * Angular's backends reject with `HttpErrorResponse`, but angular-in-memory-web-api rejects with a
 * plain response-options object (`{ status, statusText, url, body }`), so both shapes are handled.
 * Returns `undefined` for anything that is not an HTTP failure.
 */
export function readHttpFailure(error: unknown): HttpFailure | undefined {
  if (error instanceof HttpErrorResponse) {
    return { status: error.status, url: error.url, body: error.error };
  }
  if (
    typeof error === 'object' &&
    error !== null &&
    'status' in error &&
    typeof error.status === 'number'
  ) {
    const { url, body } = error as { url?: unknown; body?: unknown };
    return { status: error.status, url: typeof url === 'string' ? url : null, body };
  }
  return undefined;
}

/** Maps an HTTP failure to an {@link AppError}; `undefined` when `error` is not one. */
export function toAppError(error: unknown): AppError | undefined {
  if (error instanceof AppError) {
    return error;
  }
  const failure = readHttpFailure(error);
  if (!failure) {
    return undefined;
  }
  const kind = kindOf(failure.status);
  return new AppError({
    kind,
    status: failure.status,
    url: failure.url,
    message: serverMessage(failure.body) ?? DEFAULT_MESSAGES[kind],
    cause: error,
  });
}

function kindOf(status: number): AppErrorKind {
  if (status === 0) {
    return 'network';
  }
  if (status >= 500) {
    return 'server';
  }
  switch (status) {
    case 400:
    case 422:
      return 'bad_request';
    case 401:
      return 'unauthorized';
    case 403:
      return 'forbidden';
    case 404:
      return 'not_found';
    case 409:
      return 'conflict';
    default:
      return 'unknown';
  }
}

const DEFAULT_MESSAGES: Record<AppErrorKind, string> = {
  network: 'The server could not be reached. Check your connection and try again.',
  bad_request: 'The server rejected the request as invalid.',
  unauthorized: 'You are not signed in.',
  forbidden: 'You do not have permission to do that.',
  not_found: 'The requested item was not found.',
  conflict: 'The request conflicts with the current state of the item.',
  server: 'The server failed to handle the request. Try again in a moment.',
  unknown: 'The request failed.',
};

/** Longer text is almost certainly an HTML error page, not a message worth showing. */
const MAX_SERVER_MESSAGE_LENGTH = 200;

/** Picks a human-readable message out of a text body or a `{ error }` / `{ message }` object. */
function serverMessage(body: unknown): string | undefined {
  const candidates =
    typeof body === 'object' && body !== null
      ? [(body as Record<string, unknown>)['error'], (body as Record<string, unknown>)['message']]
      : [body];
  return candidates.find(
    (candidate): candidate is string =>
      typeof candidate === 'string' &&
      candidate.length > 0 &&
      candidate.length <= MAX_SERVER_MESSAGE_LENGTH,
  );
}
