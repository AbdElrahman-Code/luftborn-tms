import { isDevMode } from '@angular/core';

/**
 * The one place the app writes to the console; lint forbids `console` everywhere else.
 *
 * The callers are best-effort paths that swallow a failure on purpose (a full localStorage, a
 * translation file that did not load) and need to leave a trace for whoever debugs them. A
 * monitoring service would plug in here.
 *
 * It is a plain object rather than an injectable service because some callers are plain functions
 * that run outside an injection context (the card-order storage, for one).
 */
export interface Logger {
  /** Something degraded but the app carried on. Development builds only. */
  warn(message: string, cause?: unknown): void;
  /** Something the user asked for failed. Every build. */
  error(message: string, cause: unknown): void;
}

/** @param isDev whether this is a development build; `isDevMode` in the app, a stub in a test. */
export function createLogger(isDev: () => boolean): Logger {
  return {
    warn(message, ...cause) {
      if (isDev()) {
        console.warn(message, ...cause);
      }
    },
    error(message, cause) {
      console.error(message, cause);
    },
  };
}

export const logger: Logger = createLogger(isDevMode);
