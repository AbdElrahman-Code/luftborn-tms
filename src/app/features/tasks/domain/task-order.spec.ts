import { makeTask, makeTasks } from '@testing/task-fixtures';
import { Task } from './task';
import {
  columnIds,
  EMPTY_ORDER,
  groupByStatus,
  overdueFirst,
  parseOrder,
  placeTask,
  removeFromOrder,
  restoreInOrder,
  sortByOrder,
  TaskOrder,
} from './task-order';

const ids = (tasks: readonly { id: string }[]): string[] => tasks.map((task) => task.id);

/** Five tasks per column would be noisy; three To Do cards are enough to reorder. */
function threeTodos(): Task[] {
  return [
    makeTask({ id: 'a', status: 'todo' }),
    makeTask({ id: 'b', status: 'todo' }),
    makeTask({ id: 'c', status: 'todo' }),
  ];
}

describe('task order', () => {
  describe('sortByOrder', () => {
    const items = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }];

    it('arranges items by their position in the id list', () => {
      expect(ids(sortByOrder(items, ['c', 'a', 'd', 'b']))).toEqual(['c', 'a', 'd', 'b']);
    });

    it('keeps the original order when there is no explicit order', () => {
      expect(ids(sortByOrder(items, []))).toEqual(['a', 'b', 'c', 'd']);
    });

    it('puts unlisted items after the listed ones, in their original order', () => {
      expect(ids(sortByOrder(items, ['d', 'b']))).toEqual(['d', 'b', 'a', 'c']);
    });

    it('ignores listed ids that no item has', () => {
      expect(ids(sortByOrder(items, ['zzz', 'b', 'yyy']))).toEqual(['b', 'a', 'c', 'd']);
    });

    it('does not modify the array it is given', () => {
      const copy = [...items];

      sortByOrder(items, ['d']);

      expect(items).toEqual(copy);
    });
  });

  describe('groupByStatus', () => {
    it('splits the tasks into the three columns', () => {
      const groups = groupByStatus(makeTasks(), EMPTY_ORDER);

      expect(ids(groups.todo)).toEqual(['task-1', 'task-2']);
      expect(ids(groups.in_progress)).toEqual(['task-3', 'task-4']);
      expect(ids(groups.done)).toEqual(['task-5', 'task-6']);
    });

    it('sorts each column by its own order', () => {
      const groups = groupByStatus(makeTasks(), {
        todo: ['task-2', 'task-1'],
        in_progress: [],
        done: ['task-6'],
      });

      expect(ids(groups.todo)).toEqual(['task-2', 'task-1']);
      expect(ids(groups.in_progress)).toEqual(['task-3', 'task-4']);
      expect(ids(groups.done)).toEqual(['task-6', 'task-5']);
    });

    it('ignores an id listed under the wrong column', () => {
      const groups = groupByStatus(makeTasks(), {
        todo: ['task-5', 'task-2'],
        in_progress: [],
        done: [],
      });

      expect(ids(groups.todo)).toEqual(['task-2', 'task-1']);
    });
  });

  describe('columnIds', () => {
    it('lists the ids of one status in display order', () => {
      expect(
        columnIds(makeTasks(), 'done', { ...EMPTY_ORDER, done: ['task-6', 'task-5'] }),
      ).toEqual(['task-6', 'task-5']);
    });

    it('is empty for a status nobody has', () => {
      expect(columnIds([], 'todo', EMPTY_ORDER)).toEqual([]);
    });
  });

  describe('placeTask', () => {
    const place = (
      tasks: readonly Task[],
      taskId: string,
      status: Task['status'],
      visibleIds: readonly string[],
      index?: number,
      order: TaskOrder = EMPTY_ORDER,
    ): TaskOrder => placeTask({ tasks, order, taskId, status, visibleIds, index });

    describe('inside one column, with nothing hidden', () => {
      const tasks = threeTodos();
      const visible = ['a', 'b', 'c'];

      it.each([
        ['to the top', 'c', 0, ['c', 'a', 'b']],
        ['to the middle', 'a', 1, ['b', 'a', 'c']],
        ['to the bottom', 'a', 2, ['b', 'c', 'a']],
        ['nowhere (same place)', 'b', 1, ['a', 'b', 'c']],
      ])('moves a card %s', (_label, taskId, index, expected) => {
        expect(place(tasks, taskId, 'todo', visible, index).todo).toEqual(expected);
      });

      it('drops at the end when no index is given', () => {
        expect(place(tasks, 'a', 'todo', visible).todo).toEqual(['b', 'c', 'a']);
      });

      it('clamps an index that is out of range', () => {
        expect(place(tasks, 'c', 'todo', visible, -4).todo).toEqual(['c', 'a', 'b']);
        expect(place(tasks, 'a', 'todo', visible, 99).todo).toEqual(['b', 'c', 'a']);
      });
    });

    describe('into another column', () => {
      const tasks = [
        makeTask({ id: 'a', status: 'todo' }),
        makeTask({ id: 'x', status: 'in_progress' }),
        makeTask({ id: 'y', status: 'in_progress' }),
        makeTask({ id: 'z', status: 'in_progress' }),
      ];
      // The moved card already carries its new status when it is placed.
      const moved = tasks.map((task) =>
        task.id === 'a' ? { ...task, status: 'in_progress' as const } : task,
      );

      it('inserts at the given position', () => {
        expect(place(moved, 'a', 'in_progress', ['x', 'y', 'z'], 1).in_progress).toEqual([
          'x',
          'a',
          'y',
          'z',
        ]);
      });

      it('takes the card out of the column it left', () => {
        expect(place(moved, 'a', 'in_progress', ['x', 'y', 'z'], 0).todo).toEqual([]);
      });

      it('fills an empty column', () => {
        const doneTasks = [makeTask({ id: 'a', status: 'done' })];

        expect(place(doneTasks, 'a', 'done', [], 0).done).toEqual(['a']);
      });
    });

    describe('while a filter hides some cards', () => {
      // Column order: a, h1, b, h2, c, with h1 and h2 hidden by the filter.
      const tasks = ['a', 'h1', 'b', 'h2', 'c'].map((id) => makeTask({ id, status: 'todo' }));
      const order: TaskOrder = { ...EMPTY_ORDER, todo: ['a', 'h1', 'b', 'h2', 'c'] };
      const visible = ['a', 'b', 'c'];

      it('lands just before the visible card that follows', () => {
        // Dropping c at visible index 1 puts it right before b; the hidden h1 stays ahead of it.
        const result = place(tasks, 'c', 'todo', visible, 1, order);

        expect(result.todo).toEqual(['a', 'h1', 'c', 'b', 'h2']);
      });

      it('lands at the top, before the first visible card', () => {
        expect(place(tasks, 'c', 'todo', visible, 0, order).todo).toEqual([
          'c',
          'a',
          'h1',
          'b',
          'h2',
        ]);
      });

      it('lands just after the last visible card when dropped at the bottom', () => {
        expect(place(tasks, 'a', 'todo', visible, 2, order).todo).toEqual([
          'h1',
          'b',
          'h2',
          'c',
          'a',
        ]);
      });

      it('drops at the end when no other card in the column is visible', () => {
        const result = place(tasks, 'a', 'todo', ['a'], 0, order);

        expect(result.todo).toEqual(['h1', 'b', 'h2', 'c', 'a']);
      });

      it('falls back to the end when the visible neighbour is not in the column', () => {
        const result = place(tasks, 'a', 'todo', ['ghost', 'b'], 0, order);

        expect(result.todo).toEqual(['h1', 'b', 'h2', 'c', 'a']);
      });
    });

    it('lists every task of every column, so the order is fully materialised', () => {
      const result = place(makeTasks(), 'task-1', 'todo', ['task-1', 'task-2'], 1);

      expect(result).toEqual({
        todo: ['task-2', 'task-1'],
        in_progress: ['task-3', 'task-4'],
        done: ['task-5', 'task-6'],
      });
    });

    it('honours an existing order for the cards it does not move', () => {
      const order: TaskOrder = { ...EMPTY_ORDER, in_progress: ['task-4', 'task-3'] };

      expect(
        place(makeTasks(), 'task-1', 'todo', ['task-1', 'task-2'], 0, order).in_progress,
      ).toEqual(['task-4', 'task-3']);
    });
  });

  describe('removeFromOrder', () => {
    it('drops the id from whichever column lists it', () => {
      const order: TaskOrder = { todo: ['a', 'b'], in_progress: ['c'], done: ['d', 'b'] };

      expect(removeFromOrder(order, 'b')).toEqual({ todo: ['a'], in_progress: ['c'], done: ['d'] });
    });

    it('leaves the order alone for an id nobody lists', () => {
      expect(removeFromOrder({ todo: ['a'], in_progress: [], done: [] }, 'zzz')).toEqual({
        todo: ['a'],
        in_progress: [],
        done: [],
      });
    });
  });

  describe('restoreInOrder', () => {
    it('puts a card back at its old position', () => {
      const previous: TaskOrder = { todo: ['a', 'b', 'c'], in_progress: [], done: [] };
      const current: TaskOrder = { todo: ['a', 'c'], in_progress: ['b'], done: [] };

      expect(restoreInOrder(current, previous, 'b')).toEqual({
        todo: ['a', 'b', 'c'],
        in_progress: [],
        done: [],
      });
    });

    it('keeps changes made to other cards in the meantime', () => {
      const previous: TaskOrder = { todo: ['a', 'b', 'c'], in_progress: [], done: [] };
      const current: TaskOrder = { todo: ['c', 'a'], in_progress: ['b'], done: [] };

      expect(restoreInOrder(current, previous, 'b').todo).toEqual(['c', 'b', 'a']);
    });

    it('clamps the old position to the shorter list', () => {
      const previous: TaskOrder = { todo: ['a', 'b', 'c', 'd'], in_progress: [], done: [] };
      const current: TaskOrder = { todo: ['a'], in_progress: ['d'], done: [] };

      expect(restoreInOrder(current, previous, 'd').todo).toEqual(['a', 'd']);
    });

    it('leaves a card unlisted when the previous order never listed it', () => {
      const previous: TaskOrder = { todo: ['a'], in_progress: [], done: [] };
      const current: TaskOrder = { todo: ['a'], in_progress: ['b'], done: [] };

      expect(restoreInOrder(current, previous, 'b')).toEqual({
        todo: ['a'],
        in_progress: [],
        done: [],
      });
    });
  });

  describe('overdueFirst', () => {
    it('moves the overdue tasks to the front and keeps the order within each group', () => {
      const tasks = ['a', 'b', 'c', 'd'].map((id) => ({ id }));

      expect(ids(overdueFirst(tasks, new Set(['c', 'a'])))).toEqual(['a', 'c', 'b', 'd']);
    });

    it('returns a copy and leaves the list alone when nothing is overdue', () => {
      const tasks = [{ id: 'a' }, { id: 'b' }];

      const result = overdueFirst(tasks, new Set());

      expect(result).toEqual(tasks);
      expect(result).not.toBe(tasks);
    });
  });

  describe('parseOrder', () => {
    it.each([null, undefined, 'text', 42, true])('reads %j as no explicit order', (raw) => {
      expect(parseOrder(raw)).toBe(EMPTY_ORDER);
    });

    it('reads a well-formed order', () => {
      const raw = { todo: ['a'], in_progress: ['b', 'c'], done: [] };

      expect(parseOrder(raw)).toEqual(raw);
    });

    it('degrades a malformed column to empty instead of throwing', () => {
      expect(parseOrder({ todo: 'a', in_progress: { 0: 'b' }, done: null })).toEqual(EMPTY_ORDER);
    });

    it('drops entries that are not strings', () => {
      expect(parseOrder({ todo: ['a', 1, null, 'b', {}], in_progress: [], done: [] }).todo).toEqual(
        ['a', 'b'],
      );
    });

    it('ignores columns it does not know', () => {
      expect(parseOrder({ todo: ['a'], archived: ['x'] })).toEqual({
        todo: ['a'],
        in_progress: [],
        done: [],
      });
    });
  });
});
