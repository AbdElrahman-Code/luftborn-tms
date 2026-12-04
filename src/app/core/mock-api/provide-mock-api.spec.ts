import { XhrFactory } from '@angular/common';
import { HttpClient, provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';

import { Task } from '../../models/task.model';
import { provideMockApi } from './provide-mock-api';

describe('provideMockApi', () => {
  // Stands in for the network: it records that a request got this far and fails in a way that
  // cannot be mistaken for any other error.
  const buildXhr = vi.fn(() => {
    throw new Error('network reached');
  });
  let http: HttpClient;

  beforeEach(() => {
    localStorage.clear();
    buildXhr.mockClear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideMockApi({ delay: 0 }),
        { provide: XhrFactory, useValue: { build: buildXhr } },
      ],
    });
    http = TestBed.inject(HttpClient);
  });

  it('answers api/ requests from memory, without touching the network', async () => {
    const tasks = await firstValueFrom(http.get<Task[]>('api/tasks'));

    expect(tasks.length).toBeGreaterThan(0);
    expect(buildXhr).not.toHaveBeenCalled();
  });

  it('sends every other URL on to the network, as the translation files need', async () => {
    // Without the injection-context fix this rejects with NG0203 before the network is tried.
    const error = await firstValueFrom(http.get('i18n/en.json')).catch((e: unknown) => e);

    expect(error).toMatchObject({ message: 'network reached' });
    expect(buildXhr).toHaveBeenCalledOnce();
  });
});
