import { AppError, AppErrorKind } from '../../../core/http/app-error';
import { errorMessageKey } from './task-errors';

describe('errorMessageKey', () => {
  it.each<AppErrorKind>([
    'network',
    'bad_request',
    'unauthorized',
    'forbidden',
    'not_found',
    'conflict',
    'server',
    'unknown',
  ])('names the %s message after the error kind', (kind) => {
    const error = new AppError({ kind, status: 500, message: 'x', url: null });

    expect(errorMessageKey(error)).toBe(`errors.${kind}`);
  });

  it.each([new Error('boom'), 'text', null, undefined, { status: 500 }])(
    'falls back to the generic message for %j',
    (error) => {
      expect(errorMessageKey(error)).toBe('errors.unknown');
    },
  );
});
