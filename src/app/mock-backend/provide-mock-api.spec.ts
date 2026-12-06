import { XhrFactory } from '@angular/common';
import { HttpClient, provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';

import type { Task } from '@features/tasks';
import { DemoData } from '@core/state/demo-data';
import { DemoDataService } from './demo-data.service';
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

  it('sends a scope translation file on, even when its folder is named like a collection', async () => {
    // The library skips the first path segment and reads the next as the collection, so without
    // the override `i18n/tasks/en.json` is taken for the `tasks` collection and answered with 404.
    const error = await firstValueFrom(http.get('i18n/tasks/en.json')).catch((e: unknown) => e);

    expect(error).toMatchObject({ message: 'network reached' });
    expect(buildXhr).toHaveBeenCalledOnce();
  });

  it('still serves api/tasks and api/tasks/:id from memory', async () => {
    const tasks = await firstValueFrom(http.get<Task[]>('api/tasks'));
    const task = await firstValueFrom(http.get<Task>(`api/tasks/${tasks[0].id}`));

    expect(task.id).toBe(tasks[0].id);
    expect(buildXhr).not.toHaveBeenCalled();
  });

  it('binds the DemoData port to the demo backend, so a reset restores the seed', () => {
    expect(TestBed.inject(DemoData)).toBe(TestBed.inject(DemoDataService));
  });
});
