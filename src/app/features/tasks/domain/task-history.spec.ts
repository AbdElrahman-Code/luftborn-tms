import { makeTask } from '@testing/task-fixtures';
import { seedEvents } from './task-history';

const T1 = '2026-12-01T09:00:00.000Z';
const T2 = '2026-12-02T09:00:00.000Z';
const T3 = '2026-12-03T09:00:00.000Z';
const T4 = '2026-12-04T09:00:00.000Z';

describe('seedEvents', () => {
  it('has no history for no tasks', () => {
    expect(seedEvents([])).toEqual([]);
  });

  it('tells that a task was created, from its createdAt', () => {
    const task = makeTask({ id: 'task-1', title: 'Write docs', createdAt: T1, updatedAt: T1 });

    expect(seedEvents([task])).toEqual([
      { id: 'seed-created-task-1', type: 'created', taskId: 'task-1', title: 'Write docs', at: T1 },
    ]);
  });

  it('tells that a task was updated when updatedAt is later than createdAt', () => {
    const task = makeTask({ id: 'task-1', title: 'Write docs', createdAt: T1, updatedAt: T3 });

    expect(seedEvents([task])).toEqual([
      { id: 'seed-updated-task-1', type: 'updated', taskId: 'task-1', title: 'Write docs', at: T3 },
      { id: 'seed-created-task-1', type: 'created', taskId: 'task-1', title: 'Write docs', at: T1 },
    ]);
  });

  it('tells that a done task was moved to Done, from its completedAt', () => {
    const task = makeTask({
      id: 'task-9',
      title: 'Ship it',
      status: 'done',
      createdAt: T1,
      updatedAt: T3,
      completedAt: T3,
    });

    expect(seedEvents([task])).toEqual([
      {
        id: 'seed-moved-task-9',
        type: 'moved',
        taskId: 'task-9',
        title: 'Ship it',
        at: T3,
        from: 'in_progress',
        to: 'done',
      },
      { id: 'seed-created-task-9', type: 'created', taskId: 'task-9', title: 'Ship it', at: T1 },
    ]);
  });

  it('does not count the update that completed a task as a second event', () => {
    const task = makeTask({ status: 'done', createdAt: T1, updatedAt: T3, completedAt: T3 });

    expect(seedEvents([task]).map((event) => event.type)).toEqual(['moved', 'created']);
  });

  it('keeps an update that came after the task was completed', () => {
    const task = makeTask({ status: 'done', createdAt: T1, updatedAt: T4, completedAt: T3 });

    expect(seedEvents([task]).map(({ type, at }) => [type, at])).toEqual([
      ['updated', T4],
      ['moved', T3],
      ['created', T1],
    ]);
  });

  it('does not move a task that was created already done', () => {
    const task = makeTask({ status: 'done', createdAt: T2, updatedAt: T2, completedAt: T2 });

    expect(seedEvents([task]).map((event) => event.type)).toEqual(['created']);
  });

  it('ignores the completedAt of a task that is not done any more', () => {
    const task = makeTask({ status: 'todo', createdAt: T1, updatedAt: T4, completedAt: T3 });

    expect(seedEvents([task]).map((event) => event.type)).toEqual(['updated', 'created']);
  });

  it('puts the newest event of all the tasks first', () => {
    const tasks = [
      makeTask({ id: 'a', createdAt: T1, updatedAt: T1 }),
      makeTask({ id: 'b', createdAt: T2, updatedAt: T4 }),
      makeTask({ id: 'c', createdAt: T3, updatedAt: T3 }),
    ];

    expect(seedEvents(tasks).map(({ id }) => id)).toEqual([
      'seed-updated-b',
      'seed-created-c',
      'seed-created-b',
      'seed-created-a',
    ]);
  });

  it('breaks a tie by what came last in a task’s life: moved, then updated, then created', () => {
    const tasks = [
      makeTask({ id: 'x', createdAt: T2, updatedAt: T2 }),
      makeTask({ id: 'y', createdAt: T1, updatedAt: T2 }),
      makeTask({ id: 'z', status: 'done', createdAt: T1, updatedAt: T2, completedAt: T2 }),
    ];

    expect(seedEvents(tasks).map(({ id }) => id)).toEqual([
      'seed-moved-z',
      'seed-updated-y',
      'seed-created-x',
      'seed-created-y',
      'seed-created-z',
    ]);
  });

  it('gives every event an id of its own, and the same one every time', () => {
    const tasks = [
      makeTask({ id: 'a', status: 'done', createdAt: T1, updatedAt: T4, completedAt: T3 }),
      makeTask({ id: 'b', createdAt: T1, updatedAt: T2 }),
    ];

    const ids = seedEvents(tasks).map(({ id }) => id);

    expect(new Set(ids).size).toBe(ids.length);
    expect(seedEvents(tasks).map(({ id }) => id)).toEqual(ids);
  });

  it('skips a timestamp it cannot read, and keeps the rest of the task', () => {
    const tasks = [
      makeTask({ id: 'no-created', createdAt: 'yesterday', updatedAt: T3 }),
      makeTask({ id: 'no-updated', createdAt: T1, updatedAt: 'later' }),
      makeTask({
        id: 'no-completed',
        status: 'done',
        createdAt: T1,
        updatedAt: T1,
        completedAt: 'when it was done',
      }),
    ];

    expect(seedEvents(tasks).map(({ id }) => id)).toEqual([
      'seed-created-no-updated',
      'seed-created-no-completed',
    ]);
  });

  it('does not modify the tasks it reads', () => {
    const task = Object.freeze(
      makeTask({ status: 'done', createdAt: T1, updatedAt: T3, completedAt: T3 }),
    );

    expect(() => seedEvents([task])).not.toThrow();
  });
});
