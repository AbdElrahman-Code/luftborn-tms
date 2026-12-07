import type { TaskPriority, TaskStatus } from '@features/tasks';
import { makeTask, makeTasks } from '@testing/task-fixtures';
import {
  countByPriority,
  countByStatus,
  PRIORITY_ORDER,
  shareOf,
  STATUS_ORDER,
} from './task-counts';

describe('task counts', () => {
  describe('countByStatus', () => {
    it('counts the tasks in each workflow state', () => {
      expect(countByStatus(makeTasks())).toEqual({ todo: 2, in_progress: 2, done: 2 });
    });

    it('is zero for every state when there are no tasks', () => {
      expect(countByStatus([])).toEqual({ todo: 0, in_progress: 0, done: 0 });
    });

    it('counts a state that only some tasks have', () => {
      const tasks = [makeTask({ status: 'done' }), makeTask({ status: 'done' })];

      expect(countByStatus(tasks)).toEqual({ todo: 0, in_progress: 0, done: 2 });
    });

    it('skips a state it does not know instead of turning a count into NaN', () => {
      const stray = { ...makeTask(), status: 'archived' } as unknown as ReturnType<typeof makeTask>;

      expect(countByStatus([stray, makeTask({ status: 'todo' })])).toEqual({
        todo: 1,
        in_progress: 0,
        done: 0,
      });
    });
  });

  describe('countByPriority', () => {
    it('counts the tasks of each priority', () => {
      expect(countByPriority(makeTasks())).toEqual({ high: 3, medium: 2, low: 1 });
    });

    it('is zero for every priority when there are no tasks', () => {
      expect(countByPriority([])).toEqual({ high: 0, medium: 0, low: 0 });
    });

    it('skips a priority it does not know instead of turning a count into NaN', () => {
      const stray = { ...makeTask(), priority: 'urgent' } as unknown as ReturnType<typeof makeTask>;

      expect(countByPriority([stray, makeTask({ priority: 'low' })])).toEqual({
        high: 0,
        medium: 0,
        low: 1,
      });
    });
  });

  describe('the order of the keys', () => {
    it('lists the statuses as the board does, and names every one the tasks feature has', () => {
      // The object below stops compiling when the tasks feature gains or loses a status.
      const every: Record<TaskStatus, null> = { todo: null, in_progress: null, done: null };

      expect([...STATUS_ORDER]).toEqual(['todo', 'in_progress', 'done']);
      expect([...STATUS_ORDER].sort()).toEqual(Object.keys(every).sort());
    });

    it('lists the priorities highest first, and names every one the tasks feature has', () => {
      const every: Record<TaskPriority, null> = { high: null, medium: null, low: null };

      expect([...PRIORITY_ORDER]).toEqual(['high', 'medium', 'low']);
      expect([...PRIORITY_ORDER].sort()).toEqual(Object.keys(every).sort());
    });
  });

  describe('shareOf', () => {
    it('is the part as a fraction of the whole', () => {
      expect(shareOf(1, 4)).toBe(0.25);
      expect(shareOf(4, 4)).toBe(1);
    });

    it('is 0 when the whole is empty, not NaN or Infinity', () => {
      expect(shareOf(0, 0)).toBe(0);
      expect(shareOf(3, 0)).toBe(0);
    });
  });
});
