import { AppError } from '../../../core/http/app-error';

/**
 * The translation key (inside the `tasks` scope) that explains a failure to the user.
 *
 * HTTP failures arrive as {@link AppError}s whose `kind` has a message; anything else, including
 * a response that could not be parsed, gets the generic one.
 */
export function errorMessageKey(error: unknown): string {
  return `errors.${error instanceof AppError ? error.kind : 'unknown'}`;
}
