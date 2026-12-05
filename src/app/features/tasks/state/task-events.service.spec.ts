import { TestBed } from '@angular/core/testing';

import { MAX_TASK_EVENTS, TaskEventsService } from './task-events.service';

describe('TaskEventsService', () => {
  let service: TaskEventsService;

  beforeEach(() => {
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
