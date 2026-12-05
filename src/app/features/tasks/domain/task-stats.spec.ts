import { makeTask, makeTasks } from '../../../../testing/task-fixtures';
import { Task } from './task';
import { isOverdue } from './task-rules';
import { computeStats, countByStatus, overdueTaskIds } from './task-stats';

const TODAY = new Date(2026, 11, 4, 12, 0, 0);

/** A stand-in for the real rule, so these tests hold whatever `isOverdue` ends up doing. */
const lateAndNotDone = (task: Pick<Task, 'dueDate' | 'status'>): boolean =>
  task.status !== 'done' && task.dueDate < '2026-12-04';

describe('task stats', () => {
  const tasks = [
    makeTask({ id: 'a', status: 'todo', dueDate: '2026-12-01' }),
    makeTask({ id: 'b', status: 'todo', dueDate: '2026-12-09' }),
    makeTask({ id: 'c', status: 'in_progress', dueDate: '2026-11-20' }),
    makeTask({ id: 'd', status: 'in_progress', dueDate: '2026-12-30' }),
    makeTask({ id: 'e', status: 'done', dueDate: '2026-11-01' }),
  ];

  describe('overdueTaskIds', () => {
    it('collects the ids the rule flags', () => {
      expect([...overdueTaskIds(tasks, TODAY, lateAndNotDone)].sort()).toEqual(['a', 'c']);
    });

    it('hands the rule the task and the reference date', () => {
      const rule = vi.fn().mockReturnValue(false);

      overdueTaskIds([tasks[0]], TODAY, rule);

      expect(rule).toHaveBeenCalledExactlyOnceWith(tasks[0], TODAY);
    });

    it('defaults to the application rule', () => {
      const expected = makeTasks()
        .filter((task) => isOverdue(task, TODAY))
        .map((task) => task.id);

      expect([...overdueTaskIds(makeTasks(), TODAY)]).toEqual(expected);
    });
  });

  describe('computeStats', () => {
    it('counts from the tasks themselves', () => {
      expect(computeStats(tasks, TODAY, lateAndNotDone)).toEqual({
        total: 5,
        completed: 1,
        inProgress: 2,
        overdue: 2,
      });
    });

    it('is all zeros for no tasks', () => {
      expect(computeStats([], TODAY, lateAndNotDone)).toEqual({
        total: 0,
        completed: 0,
        inProgress: 0,
        overdue: 0,
      });
    });

    it('defaults to the application rule and to today', () => {
      const expected = makeTasks().filter((task) => isOverdue(task, new Date())).length;

      expect(computeStats(makeTasks()).overdue).toBe(expected);
    });
  });

  describe('countByStatus', () => {
    it('counts each workflow state and the total', () => {
      expect(countByStatus(tasks)).toEqual({ all: 5, todo: 2, in_progress: 2, done: 1 });
    });

    it('is all zeros for no tasks', () => {
      expect(countByStatus([])).toEqual({ all: 0, todo: 0, in_progress: 0, done: 0 });
    });
  });
});
