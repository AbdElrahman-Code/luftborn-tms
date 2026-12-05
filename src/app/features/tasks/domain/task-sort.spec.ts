import { makeTask } from '../../../../testing/task-fixtures';
import { Task } from './task';
import { isSortField, SORT_FIELDS, sortTasks, TaskSort, toTaskSort } from './task-sort';

const person = (name: string): Task['assignee'] => ({
  id: name,
  name,
  avatar: name.slice(0, 2).toUpperCase(),
  email: `${name}@company.com`,
});

const ids = (tasks: readonly Task[]): string[] => tasks.map((task) => task.id);

describe('sortTasks', () => {
  const asc = (field: TaskSort['field']): TaskSort => ({ field, direction: 'asc' });
  const desc = (field: TaskSort['field']): TaskSort => ({ field, direction: 'desc' });

  describe('without a sort', () => {
    const tasks = [makeTask({ id: 'b' }), makeTask({ id: 'a' })];

    it('keeps the order it was given, in a new array', () => {
      const result = sortTasks(tasks, null);

      expect(ids(result)).toEqual(['b', 'a']);
      expect(result).not.toBe(tasks);
    });
  });

  describe('by title', () => {
    const tasks = [
      makeTask({ id: '1', title: 'banana' }),
      makeTask({ id: '2', title: 'Apple' }),
      makeTask({ id: '3', title: 'Cherry' }),
    ];

    it('orders ascending, ignoring case', () => {
      expect(ids(sortTasks(tasks, asc('title')))).toEqual(['2', '1', '3']);
    });

    it('orders descending', () => {
      expect(ids(sortTasks(tasks, desc('title')))).toEqual(['3', '1', '2']);
    });

    it('reads digits as numbers', () => {
      const numbered = [
        makeTask({ id: '10', title: 'Task 10' }),
        makeTask({ id: '2', title: 'Task 2' }),
        makeTask({ id: '1', title: 'Task 1' }),
      ];

      expect(ids(sortTasks(numbered, asc('title')))).toEqual(['1', '2', '10']);
    });

    it('ignores accents', () => {
      const accented = [
        makeTask({ id: 'z', title: 'Zebra' }),
        makeTask({ id: 'e', title: 'Élan' }),
        makeTask({ id: 'f', title: 'Fable' }),
      ];

      expect(ids(sortTasks(accented, asc('title')))).toEqual(['e', 'f', 'z']);
    });

    it('follows the alphabet of the language', () => {
      const arabic = [
        makeTask({ id: 'm', title: 'مهمة' }),
        makeTask({ id: 'a', title: 'أولى' }),
        makeTask({ id: 'b', title: 'بداية' }),
      ];

      expect(ids(sortTasks(arabic, asc('title'), 'ar'))).toEqual(['a', 'b', 'm']);
    });
  });

  describe('by status', () => {
    const tasks = [
      makeTask({ id: 'done', status: 'done' }),
      makeTask({ id: 'todo', status: 'todo' }),
      makeTask({ id: 'doing', status: 'in_progress' }),
    ];

    it('follows the workflow, not the alphabet', () => {
      expect(ids(sortTasks(tasks, asc('status')))).toEqual(['todo', 'doing', 'done']);
    });

    it('reverses it', () => {
      expect(ids(sortTasks(tasks, desc('status')))).toEqual(['done', 'doing', 'todo']);
    });
  });

  describe('by priority', () => {
    const tasks = [
      makeTask({ id: 'low', priority: 'low' }),
      makeTask({ id: 'high', priority: 'high' }),
      makeTask({ id: 'medium', priority: 'medium' }),
    ];

    it('puts the most urgent first when ascending', () => {
      expect(ids(sortTasks(tasks, asc('priority')))).toEqual(['high', 'medium', 'low']);
    });

    it('puts the least urgent first when descending', () => {
      expect(ids(sortTasks(tasks, desc('priority')))).toEqual(['low', 'medium', 'high']);
    });
  });

  describe('by assignee', () => {
    const tasks = [
      makeTask({ id: 'mike', assignee: person('Mike Johnson') }),
      makeTask({ id: 'john', assignee: person('John Doe') }),
      makeTask({ id: 'sarah', assignee: person('Sarah Smith') }),
    ];

    it('orders by name', () => {
      expect(ids(sortTasks(tasks, asc('assignee')))).toEqual(['john', 'mike', 'sarah']);
      expect(ids(sortTasks(tasks, desc('assignee')))).toEqual(['sarah', 'mike', 'john']);
    });
  });

  describe('by due date', () => {
    const tasks = [
      makeTask({ id: 'later', dueDate: '2026-12-20' }),
      makeTask({ id: 'sooner', dueDate: '2026-12-05' }),
      makeTask({ id: 'next-year', dueDate: '2027-01-02' }),
    ];

    it('orders by the day, earliest first when ascending', () => {
      expect(ids(sortTasks(tasks, asc('dueDate')))).toEqual(['sooner', 'later', 'next-year']);
    });

    it('puts the latest first when descending', () => {
      expect(ids(sortTasks(tasks, desc('dueDate')))).toEqual(['next-year', 'later', 'sooner']);
    });

    it('puts a task whose date cannot be read last, whichever way it runs', () => {
      const unreadable = [makeTask({ id: 'soon', dueDate: 'soon' }), ...tasks];

      expect(ids(sortTasks(unreadable, asc('dueDate')))).toEqual([
        'sooner',
        'later',
        'next-year',
        'soon',
      ]);
      expect(ids(sortTasks(unreadable, desc('dueDate')))).toEqual([
        'next-year',
        'later',
        'sooner',
        'soon',
      ]);
    });

    it('keeps tasks with unreadable dates in their original order', () => {
      const unreadable = [
        makeTask({ id: 'x', dueDate: 'soon' }),
        makeTask({ id: 'y', dueDate: 'later' }),
      ];

      expect(ids(sortTasks(unreadable, asc('dueDate')))).toEqual(['x', 'y']);
      expect(ids(sortTasks(unreadable, desc('dueDate')))).toEqual(['x', 'y']);
    });
  });

  describe('ties', () => {
    const tasks = [
      makeTask({ id: '1', priority: 'high' }),
      makeTask({ id: '2', priority: 'low' }),
      makeTask({ id: '3', priority: 'high' }),
      makeTask({ id: '4', priority: 'low' }),
    ];

    it('keep their original order when ascending', () => {
      expect(ids(sortTasks(tasks, asc('priority')))).toEqual(['1', '3', '2', '4']);
    });

    it('keep their original order when descending too', () => {
      expect(ids(sortTasks(tasks, desc('priority')))).toEqual(['2', '4', '1', '3']);
    });
  });

  it('does not change the tasks it is given', () => {
    const tasks = [makeTask({ id: 'b', title: 'B' }), makeTask({ id: 'a', title: 'A' })];

    sortTasks(tasks, asc('title'));

    expect(ids(tasks)).toEqual(['b', 'a']);
  });
});

describe('toTaskSort', () => {
  it('reads a column and a direction', () => {
    expect(toTaskSort('priority', 'desc')).toEqual({ field: 'priority', direction: 'desc' });
  });

  it('reads a cleared direction as no sort', () => {
    expect(toTaskSort('priority', '')).toBeNull();
  });

  it('reads a column that cannot be sorted as no sort', () => {
    expect(toTaskSort('actions', 'asc')).toBeNull();
  });
});

describe('isSortField', () => {
  it.each(SORT_FIELDS)('knows %s', (field) => {
    expect(isSortField(field)).toBe(true);
  });

  it('does not know anything else', () => {
    expect(isSortField('actions')).toBe(false);
    expect(isSortField('')).toBe(false);
  });
});
