import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Injectable } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { NEW_TASK_ACTION } from '@core/layout/new-task-action';
import { ActivityFeed } from '@core/state/activity-feed';
import { DemoData } from '@core/state/demo-data';
import { provideTestTransloco } from '@testing/transloco';
import { TaskGateway } from './data/task-gateway';
import { HttpTaskGateway } from './data/http-task-gateway';
import { provideTasks } from './provide-tasks';
import { ORDER_STORAGE_KEY } from './state/order-storage';
import { TaskEventsService } from './state/task-events.service';
import { TaskDialogService } from './task-dialog.service';

@Injectable()
class FakeDemoData extends DemoData {
  protected override restore(): void {
    // Nothing to restore: only the notification matters here.
  }
}

describe('provideTasks', () => {
  function configure({ demo = true } = {}): void {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideTasks(),
        provideTestTransloco(),
        demo ? [{ provide: DemoData, useClass: FakeDemoData }] : [],
      ],
    });
  }

  beforeEach(() => localStorage.clear());
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('binds the data port to the HTTP adapter', () => {
    configure();

    expect(TestBed.inject(TaskGateway)).toBeInstanceOf(HttpTaskGateway);
  });

  it("feeds core's activity drawer from the feature's event log", () => {
    configure();

    expect(TestBed.inject(ActivityFeed)).toBe(TestBed.inject(TaskEventsService));
  });

  it('opens the task form when the shell asks for a new task', async () => {
    configure();
    const open = vi.spyOn(TaskDialogService.prototype, 'open').mockImplementation(() => undefined);

    TestBed.inject(NEW_TASK_ACTION)();

    await vi.waitFor(() => expect(open).toHaveBeenCalledOnce());
  });

  it('reports a failure to open the form instead of throwing it at the button', async () => {
    configure();
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(TaskDialogService.prototype, 'open').mockImplementation(() => {
      throw new Error('boom');
    });

    TestBed.inject(NEW_TASK_ACTION)();

    await vi.waitFor(() =>
      expect(error).toHaveBeenCalledWith('[tasks] could not open the task form', expect.any(Error)),
    );
  });

  it('forgets the activity and the stored card order on a demo reset, with no page open', () => {
    configure();
    localStorage.setItem(
      ORDER_STORAGE_KEY,
      JSON.stringify({ todo: ['task-2'], in_progress: [], done: [] }),
    );
    const events = TestBed.inject(TaskEventsService);
    events.record({ type: 'created', taskId: 'task-1', title: 'One' });

    TestBed.inject(DemoData).reset();

    expect(events.events()).toEqual([]);
    expect(JSON.parse(localStorage.getItem(ORDER_STORAGE_KEY) ?? 'null')).toEqual({
      todo: [],
      in_progress: [],
      done: [],
    });
  });

  it('works without a demo backend', () => {
    configure({ demo: false });

    expect(() => TestBed.inject(TaskEventsService)).not.toThrow();
  });
});
