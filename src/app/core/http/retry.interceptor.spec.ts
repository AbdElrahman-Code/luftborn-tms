import {
  HttpClient,
  HttpErrorResponse,
  HttpHandlerFn,
  HttpRequest,
  HttpResponse,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { defer, of, throwError } from 'rxjs';

import {
  MAX_RETRIES,
  RETRY_BASE_DELAY_MS,
  isRetryable,
  retryInterceptor,
} from './retry.interceptor';

const SERVICE_UNAVAILABLE = { status: 503, statusText: 'Service Unavailable' };

describe('retryInterceptor', () => {
  let http: HttpClient;
  let backend: HttpTestingController;

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([retryInterceptor])),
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

  it('retries a GET with exponential backoff on 503 and returns the eventual success', async () => {
    let result: unknown;
    let error: unknown;
    http.get('/api/tasks').subscribe({ next: (v) => (result = v), error: (e) => (error = e) });

    backend.expectOne('/api/tasks').flush('down', SERVICE_UNAVAILABLE);
    await vi.advanceTimersByTimeAsync(RETRY_BASE_DELAY_MS - 1);
    backend.expectNone('/api/tasks');
    await vi.advanceTimersByTimeAsync(1);

    backend.expectOne('/api/tasks').flush('down', SERVICE_UNAVAILABLE);
    await vi.advanceTimersByTimeAsync(RETRY_BASE_DELAY_MS * 2 - 1);
    backend.expectNone('/api/tasks');
    await vi.advanceTimersByTimeAsync(1);

    backend.expectOne('/api/tasks').flush([{ id: 'task-001' }]);
    expect(result).toEqual([{ id: 'task-001' }]);
    expect(error).toBeUndefined();
  });

  it('gives up after the allowed retries and surfaces the last error', async () => {
    let error: unknown;
    http.get('/api/tasks').subscribe({ error: (e) => (error = e) });

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
      backend.expectOne('/api/tasks').flush('down', SERVICE_UNAVAILABLE);
      await vi.advanceTimersByTimeAsync(RETRY_BASE_DELAY_MS * 2 ** attempt);
    }

    backend.expectNone('/api/tasks');
    expect(error).toBeInstanceOf(HttpErrorResponse);
    expect(error).toMatchObject({ status: 503 });
  });

  it('retries when the network fails (status 0)', async () => {
    let result: unknown;
    http.get('/api/tasks').subscribe((v) => (result = v));

    backend.expectOne('/api/tasks').error(new ProgressEvent('error'));
    await vi.advanceTimersByTimeAsync(RETRY_BASE_DELAY_MS);

    backend.expectOne('/api/tasks').flush(['recovered']);
    expect(result).toEqual(['recovered']);
  });

  it('does not retry a 404', async () => {
    let error: unknown;
    http.get('/api/tasks/task-999').subscribe({ error: (e) => (error = e) });

    backend
      .expectOne('/api/tasks/task-999')
      .flush('missing', { status: 404, statusText: 'Not Found' });
    await vi.advanceTimersByTimeAsync(RETRY_BASE_DELAY_MS * 10);

    backend.expectNone('/api/tasks/task-999');
    expect(error).toMatchObject({ status: 404 });
  });

  it('does not retry mutations, because replaying a POST could create a task twice', async () => {
    let error: unknown;
    http.post('/api/tasks', {}).subscribe({ error: (e) => (error = e) });

    backend.expectOne('/api/tasks').flush('down', SERVICE_UNAVAILABLE);
    await vi.advanceTimersByTimeAsync(RETRY_BASE_DELAY_MS * 10);

    backend.expectNone('/api/tasks');
    expect(error).toMatchObject({ status: 503 });
  });

  it('retries the plain error objects that angular-in-memory-web-api rejects with', async () => {
    // Cold like the real HttpClient chain: every retry resubscribes, so count subscriptions.
    let calls = 0;
    const next: HttpHandlerFn = () =>
      defer(() => {
        calls++;
        return calls < 3
          ? throwError(() => ({ status: 503, statusText: 'Service Unavailable', body: null }))
          : of(new HttpResponse({ body: 'ok' }));
      });
    let result: unknown;

    retryInterceptor(new HttpRequest('GET', '/api/tasks'), next).subscribe((event) => {
      if (event instanceof HttpResponse) {
        result = event.body;
      }
    });
    await vi.advanceTimersByTimeAsync(RETRY_BASE_DELAY_MS * 3);

    expect(calls).toBe(3);
    expect(result).toBe('ok');
  });
});

describe('isRetryable', () => {
  it.each([0, 500, 502, 503, 504, 599])('is true for status %i', (status) => {
    expect(isRetryable(new HttpErrorResponse({ status }))).toBe(true);
  });

  it.each([400, 401, 403, 404, 409, 422])('is false for status %i', (status) => {
    expect(isRetryable(new HttpErrorResponse({ status }))).toBe(false);
  });

  it('understands plain objects with a status, as the in-memory web API produces', () => {
    expect(isRetryable({ status: 500 })).toBe(true);
    expect(isRetryable({ status: 404 })).toBe(false);
  });

  it.each([new Error('boom'), null, undefined, 'text', { message: 'no status' }])(
    'is false for a failure that is not an HTTP response: %o',
    (error) => {
      expect(isRetryable(error)).toBe(false);
    },
  );
});
