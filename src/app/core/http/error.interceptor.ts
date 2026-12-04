import { HttpInterceptorFn } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';

import { toAppError } from './app-error';

/**
 * Turns HTTP failures into a typed {@link AppError} and rethrows it, so callers never deal with
 * raw `HttpErrorResponse`s. Anything that is not an HTTP failure passes through unchanged.
 *
 * It only maps; showing the error (snackbar, inline state) is the caller's job.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) =>
  next(req).pipe(catchError((error: unknown) => throwError(() => toAppError(error) ?? error)));
