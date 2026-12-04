import {
  HttpClient,
  HttpErrorResponse,
  HttpRequest,
  HttpResponse,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { importProvidersFrom } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HttpClientInMemoryWebApiModule } from 'angular-in-memory-web-api';
import { firstValueFrom, of, throwError } from 'rxjs';

import { InMemoryDataService, MOCK_API_CONFIG } from '../mock-api/in-memory-data.service';
import { AppError, AppErrorKind } from './app-error';
import { errorInterceptor } from './error.interceptor';

describe('errorInterceptor', () => {
  let http: HttpClient;
  let backend: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  /** Sends a GET that the backend answers with `status`, and returns what the caller receives. */
  function failWith(status: number, body: string | object | null = null): AppError {
    let caught: unknown;
    http.get('/api/tasks/task-001').subscribe({ error: (e: unknown) => (caught = e) });
    const pending = backend.expectOne('/api/tasks/task-001');
    if (status === 0) {
      pending.error(new ProgressEvent('error'));
    } else {
      pending.flush(body, { status, statusText: 'Failure' });
    }
    return caught as AppError;
  }

  const cases: [status: number, kind: AppErrorKind][] = [
    [0, 'network'],
    [400, 'bad_request'],
    [422, 'bad_request'],
    [401, 'unauthorized'],
    [403, 'forbidden'],
    [404, 'not_found'],
    [409, 'conflict'],
    [500, 'server'],
    [503, 'server'],
    [418, 'unknown'],
  ];

  it.each(cases)('maps status %i to the %s kind', (status, kind) => {
    const error = failWith(status);

    expect(error).toBeInstanceOf(AppError);
    expect(error).toMatchObject({ kind, status });
  });

  it('keeps the url and the original HttpErrorResponse as the cause', () => {
    const error = failWith(404, { error: 'Task not found' });

    expect(error.url).toBe('/api/tasks/task-001');
    expect(error.cause).toBeInstanceOf(HttpErrorResponse);
    expect((error.cause as HttpErrorResponse).status).toBe(404);
  });

  describe('message', () => {
    it.each([
      ['an { error } body', { error: 'Task not found' }, 'Task not found'],
      ['a { message } body', { message: 'Title is required' }, 'Title is required'],
      ['a text body', 'Gateway down', 'Gateway down'],
    ])('is taken from %s', (_label, body, expected) => {
      expect(failWith(500, body).message).toBe(expected);
    });

    it('falls back to a default for the kind when the body says nothing useful', () => {
      expect(failWith(500).message).toBe(
        'The server failed to handle the request. Try again in a moment.',
      );
      expect(failWith(404, {}).message).toBe('The requested item was not found.');
    });

    it('ignores a text body that is long enough to be an HTML error page', () => {
      const page = '<html>' + 'x'.repeat(300) + '</html>';

      expect(failWith(502, page).message).toBe(
        'The server failed to handle the request. Try again in a moment.',
      );
    });
  });

  describe('retryable', () => {
    it('is true for a lost connection and for server faults', () => {
      expect(failWith(0).retryable).toBe(true);
      expect(failWith(503).retryable).toBe(true);
    });

    it('is false for errors the user has to resolve', () => {
      expect(failWith(404).retryable).toBe(false);
      expect(failWith(400).retryable).toBe(false);
      expect(failWith(409).retryable).toBe(false);
    });
  });

  it('passes successful responses through untouched', () => {
    let result: unknown;
    http.get('/api/tasks').subscribe((value) => (result = value));

    backend.expectOne('/api/tasks').flush([{ id: 'task-001' }]);

    expect(result).toEqual([{ id: 'task-001' }]);
  });

  it('rethrows failures that are not HTTP responses unchanged', () => {
    const boom = new Error('boom');
    let caught: unknown;

    errorInterceptor(new HttpRequest('GET', '/api/tasks'), () => throwError(() => boom)).subscribe({
      error: (e: unknown) => (caught = e),
    });

    expect(caught).toBe(boom);
  });

  it('does not wrap an AppError a second time', () => {
    const existing = new AppError({ kind: 'server', status: 500, message: 'x', url: null });
    let caught: unknown;

    errorInterceptor(new HttpRequest('GET', '/api/tasks'), () =>
      throwError(() => existing),
    ).subscribe({ error: (e: unknown) => (caught = e) });

    expect(caught).toBe(existing);
  });

  it('forwards events of a successful request unchanged', () => {
    const response = new HttpResponse({ body: 'ok' });
    const events: unknown[] = [];

    errorInterceptor(new HttpRequest('GET', '/api/tasks'), () => of(response)).subscribe((event) =>
      events.push(event),
    );

    expect(events).toEqual([response]);
  });
});

describe('errorInterceptor with the in-memory web API', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        importProvidersFrom(
          HttpClientInMemoryWebApiModule.forRoot(InMemoryDataService, {
            ...MOCK_API_CONFIG,
            delay: 0,
          }),
        ),
      ],
    });
  });

  it('maps the plain error objects the mock backend rejects with', async () => {
    const http = TestBed.inject(HttpClient);

    const error = await firstValueFrom(http.get('api/tasks/task-999')).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(AppError);
    expect(error).toMatchObject({ kind: 'not_found', status: 404 });
    expect((error as AppError).message).toContain('task-999');
  });
});
