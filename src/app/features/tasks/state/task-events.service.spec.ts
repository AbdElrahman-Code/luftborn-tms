import { Injectable, Provider } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import {
  FakeTaskGateway,
  injectFakeTaskGateway,
  provideFakeTaskGateway,
} from '@testing/fake-task-gateway';
import { makeTask } from '@testing/task-fixtures';
import { DemoData } from '@core/state/demo-data';
import { NOW } from '@shared/utils/clock';
import { Task } from '../domain/task';
import { MAX_TASK_EVENTS, TaskEventsService } from './task-events.service';

/** A demo backend that has nothing to restore: only the reset's notification matters here. */
@Injectable()
class FakeDemoData extends DemoData {
  protected override restore(): void {
    // Nothing to restore.
  }
}

const T1 = '2026-12-01T09:00:00.000Z';
const T2 = '2026-12-02T09:00:00.000Z';
const T3 = '2026-12-03T09:00:00.000Z';

/** One task that was only created and one that was created, then finished. */
function tasksWithHistory(): Task[] {
  return [
    makeTask({ id: 'task-1', title: 'First', createdAt: T1, updatedAt: T1 }),
    makeTask({
      id: 'task-2',
      title: 'Second',
      status: 'done',
      createdAt: T2,
      updatedAt: T3,
      completedAt: T3,
    }),
  ];
}

describe('TaskEventsService', () => {
  let gateway: FakeTaskGateway;
  let service: TaskEventsService;

  /** Wires the service to a fake gateway whose tasks are in the state the test sets up first. */
  function create(options: { loading?: boolean; providers?: Provider[] } = {}): void {
    TestBed.configureTestingModule({
      providers: [
        provideFakeTaskGateway(),
        { provide: DemoData, useClass: FakeDemoData },
        ...(options.providers ?? []),
      ],
    });
    gateway = injectFakeTaskGateway();
    if (options.loading) {
      gateway.tasks.startLoading();
    }
  }

  const types = (): string[] => service.events().map((event) => `${event.type} ${event.taskId}`);

  describe('as a log', () => {
    beforeEach(() => {
      create();
      service = TestBed.inject(TaskEventsService);
    });

    it('starts empty', () => {
      expect(service.events()).toEqual([]);
    });

    it('stamps what it records with an id and the current time', () => {
      const before = Date.now();

      const entry = service.record({ type: 'created', taskId: 'task-1', title: 'Write tests' });

      expect(entry).toMatchObject({ type: 'created', taskId: 'task-1', title: 'Write tests' });
      expect(entry.id).toMatch(/^event-\d+$/);
      expect(Date.parse(entry.at)).toBeGreaterThanOrEqual(before);
      expect(Date.parse(entry.at)).toBeLessThanOrEqual(Date.now());
      expect(service.events()).toEqual([entry]);
    });

    it('keeps the newest first', () => {
      service.record({ type: 'created', taskId: 'task-1', title: 'First' });
      service.record({ type: 'updated', taskId: 'task-1', title: 'Second' });
      service.record({ type: 'deleted', taskId: 'task-1', title: 'Third' });

      expect(service.events().map((event) => event.title)).toEqual(['Third', 'Second', 'First']);
    });

    it('gives every event its own id', () => {
      for (let i = 0; i < 5; i += 1) {
        service.record({ type: 'updated', taskId: 'task-1', title: `Edit ${i}` });
      }

      const ids = service.events().map((event) => event.id);
      expect(new Set(ids).size).toBe(5);
    });

    it('carries where a moved task came from and went to', () => {
      const entry = service.record({
        type: 'moved',
        taskId: 'task-2',
        title: 'Ship it',
        from: 'in_progress',
        to: 'done',
      });

      expect(entry).toMatchObject({ from: 'in_progress', to: 'done' });
    });

    it('does not mark what it records as seeded history', () => {
      const entry = service.record({ type: 'created', taskId: 'task-1', title: 'Live' });

      expect(entry.seeded).toBeUndefined();
    });

    it(`never keeps more than ${MAX_TASK_EVENTS} events, dropping the oldest`, () => {
      for (let i = 1; i <= MAX_TASK_EVENTS + 10; i += 1) {
        service.record({ type: 'updated', taskId: 'task-1', title: `Edit ${i}` });
      }

      const titles = service.events().map((event) => event.title);
      expect(titles).toHaveLength(MAX_TASK_EVENTS);
      expect(titles[0]).toBe(`Edit ${MAX_TASK_EVENTS + 10}`);
      expect(titles[titles.length - 1]).toBe('Edit 11');
    });

    it('empties the log on request, and keeps numbering after it', () => {
      const first = service.record({ type: 'created', taskId: 'task-1', title: 'A' });

      service.clear();
      const second = service.record({ type: 'created', taskId: 'task-2', title: 'B' });

      expect(service.events()).toEqual([second]);
      expect(second.id).not.toBe(first.id);
    });
  });

  describe('time stamps', () => {
    it('come from the NOW clock, like every other time the feature writes', () => {
      create({
        providers: [{ provide: NOW, useValue: () => new Date('2026-12-05T08:00:00.000Z') }],
      });
      service = TestBed.inject(TaskEventsService);

      const entry = service.record({ type: 'created', taskId: 'task-1', title: 'Write tests' });

      expect(entry.at).toBe('2026-12-05T08:00:00.000Z');
    });
  });

  describe('history seeded from the loaded tasks', () => {
    it('starts with what the tasks’ timestamps tell, newest first', () => {
      create();
      gateway.tasks.succeed(tasksWithHistory());
      service = TestBed.inject(TaskEventsService);

      TestBed.tick();

      expect(types()).toEqual(['moved task-2', 'created task-2', 'created task-1']);
      expect(service.events()[0]).toMatchObject({
        id: 'seed-moved-task-2',
        title: 'Second',
        at: T3,
        from: 'in_progress',
        to: 'done',
      });
    });

    it('marks it as seeded, so that the bell does not count it as news', () => {
      create();
      gateway.tasks.succeed(tasksWithHistory());
      service = TestBed.inject(TaskEventsService);

      TestBed.tick();

      expect(service.events()).toHaveLength(3);
      expect(service.events().every((event) => event.seeded === true)).toBe(true);
    });

    it('waits for the tasks to arrive', () => {
      create({ loading: true });
      service = TestBed.inject(TaskEventsService);
      TestBed.tick();
      expect(service.events()).toEqual([]);

      gateway.tasks.succeed(tasksWithHistory());
      TestBed.tick();

      expect(types()).toEqual(['moved task-2', 'created task-2', 'created task-1']);
    });

    it('waits for a failed load to be retried', () => {
      create();
      gateway.tasks.fail(new Error('offline'));
      service = TestBed.inject(TaskEventsService);
      TestBed.tick();
      expect(service.events()).toEqual([]);

      gateway.tasks.succeed(tasksWithHistory());
      TestBed.tick();

      expect(service.events()).toHaveLength(3);
    });

    it('does not read a list that is being refreshed: that is the one from before', () => {
      create();
      gateway.tasks.succeed([
        makeTask({ id: 'old', title: 'Before', createdAt: T1, updatedAt: T1 }),
      ]);
      gateway.tasks.isLoading.set(true);
      service = TestBed.inject(TaskEventsService);
      TestBed.tick();
      expect(service.events()).toEqual([]);

      gateway.tasks.succeed(tasksWithHistory());
      TestBed.tick();

      expect(types()).toEqual(['moved task-2', 'created task-2', 'created task-1']);
    });

    it('seeds once: the lists that follow a change add nothing', () => {
      create();
      gateway.tasks.succeed(tasksWithHistory());
      service = TestBed.inject(TaskEventsService);
      TestBed.tick();

      gateway.tasks.succeed([
        ...tasksWithHistory(),
        makeTask({ id: 'task-3', title: 'Third', createdAt: T3, updatedAt: T3 }),
      ]);
      TestBed.tick();

      expect(service.events()).toHaveLength(3);
    });

    it('keeps what happened live in front of the history', () => {
      create({ loading: true });
      service = TestBed.inject(TaskEventsService);
      const live = service.record({ type: 'created', taskId: 'task-9', title: 'Live' });

      gateway.tasks.succeed(tasksWithHistory());
      TestBed.tick();

      expect(service.events().map((event) => event.id)).toEqual([
        live.id,
        'seed-moved-task-2',
        'seed-created-task-2',
        'seed-created-task-1',
      ]);
    });

    it('leaves out the tasks that the log already knows from what happened live', () => {
      create({ loading: true });
      service = TestBed.inject(TaskEventsService);
      service.record({ type: 'updated', taskId: 'task-2', title: 'Second' });

      gateway.tasks.succeed(tasksWithHistory());
      TestBed.tick();

      expect(types()).toEqual(['updated task-2', 'created task-1']);
    });

    it(`stops at ${MAX_TASK_EVENTS} events, keeping the newest`, () => {
      const day = (offset: number): string => new Date(Date.UTC(2026, 0, 1 + offset)).toISOString();
      const many = Array.from({ length: MAX_TASK_EVENTS }, (_, index) =>
        makeTask({
          id: `task-${index}`,
          createdAt: day(index),
          updatedAt: day(index + 100),
        }),
      );
      create();
      gateway.tasks.succeed(many);
      service = TestBed.inject(TaskEventsService);

      TestBed.tick();

      expect(service.events()).toHaveLength(MAX_TASK_EVENTS);
      expect(service.events()[0]).toMatchObject({
        type: 'updated',
        taskId: `task-${MAX_TASK_EVENTS - 1}`,
      });
    });

    it('does not come back after the log has been emptied', () => {
      create();
      gateway.tasks.succeed(tasksWithHistory());
      service = TestBed.inject(TaskEventsService);
      TestBed.tick();
      expect(service.events()).toHaveLength(3);

      service.clear();
      TestBed.tick();

      expect(service.events()).toEqual([]);
    });
  });

  describe('on "Reset demo data"', () => {
    beforeEach(() => {
      create();
      gateway.tasks.succeed(tasksWithHistory());
      service = TestBed.inject(TaskEventsService);
      TestBed.tick();
      service.record({ type: 'deleted', taskId: 'task-1', title: 'Gone' });
    });

    it('empties the log at once and asks for the restored list', () => {
      const reloads = gateway.tasks.reloads;

      TestBed.inject(DemoData).reset();

      expect(service.events()).toEqual([]);
      expect(gateway.tasks.reloads).toBe(reloads + 1);
    });

    it('seeds it again from the restored list once that has arrived', () => {
      TestBed.inject(DemoData).reset();
      // What the real resource does the moment it is asked to reload.
      gateway.tasks.isLoading.set(true);
      TestBed.tick();
      expect(service.events()).toEqual([]);

      gateway.tasks.succeed([
        makeTask({ id: 'task-7', title: 'Restored', createdAt: T1, updatedAt: T1 }),
      ]);
      TestBed.tick();

      expect(types()).toEqual(['created task-7']);
      expect(service.events()[0].seeded).toBe(true);
    });
  });
});
