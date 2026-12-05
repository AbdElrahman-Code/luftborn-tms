import { dueLabel, DueLabelTask } from './due-label';
import { isOverdue } from './task-rules';

/** Friday 4 December 2026, local noon: a fixed clock, so no test depends on the real date. */
const TODAY = new Date(2026, 11, 4, 12, 0, 0);

/** A local moment `daysAgo` days before `TODAY`, as the ISO string the API stores. */
const isoDaysAgo = (daysAgo: number): string =>
  new Date(2026, 11, 4 - daysAgo, 12, 0, 0).toISOString();

function open(dueDate: string, overrides: Partial<DueLabelTask> = {}): DueLabelTask {
  return { status: 'todo', dueDate, updatedAt: isoDaysAgo(1), ...overrides };
}

function done(
  completedAt: string | undefined,
  overrides: Partial<DueLabelTask> = {},
): DueLabelTask {
  return {
    status: 'done',
    dueDate: '2026-12-01',
    completedAt,
    updatedAt: isoDaysAgo(9),
    ...overrides,
  };
}

describe('dueLabel', () => {
  describe('for a task that is still open', () => {
    it('says "today" for a task due today', () => {
      expect(dueLabel(open('2026-12-04'), TODAY, { overdue: false })).toEqual({
        kind: 'due',
        key: 'tasks.due.today',
        params: {},
      });
    });

    it('says "tomorrow" for the next day', () => {
      expect(dueLabel(open('2026-12-05'), TODAY, { overdue: false })).toEqual({
        kind: 'due',
        key: 'tasks.due.tomorrow',
        params: {},
      });
    });

    it('says "in 1 week" for exactly seven days', () => {
      expect(dueLabel(open('2026-12-11'), TODAY, { overdue: false })).toEqual({
        kind: 'due',
        key: 'tasks.due.inOneWeek',
        params: {},
      });
    });

    it.each([
      ['2026-12-06', 2],
      ['2026-12-10', 6],
      ['2026-12-12', 8],
      ['2027-01-04', 31],
    ])('counts the days to %s', (dueDate, count) => {
      expect(dueLabel(open(dueDate), TODAY, { overdue: false })).toEqual({
        kind: 'due',
        key: 'tasks.due.inDays.other',
        params: { count },
      });
    });

    it('picks the Arabic plural category for the counted message', () => {
      const key = (dueDate: string): string | undefined =>
        dueLabel(open(dueDate), TODAY, { lang: 'ar', overdue: false })?.key;

      expect(key('2026-12-06')).toBe('tasks.due.inDays.two');
      expect(key('2026-12-09')).toBe('tasks.due.inDays.few');
      expect(key('2026-12-20')).toBe('tasks.due.inDays.many');
      expect(key('2027-03-14')).toBe('tasks.due.inDays.other'); // 100 days: the 100s are "other"
    });

    it('is not fooled by the time of day', () => {
      const lateEvening = new Date(2026, 11, 4, 23, 59, 59);
      const earlyMorning = new Date(2026, 11, 4, 0, 0, 1);

      expect(dueLabel(open('2026-12-05'), lateEvening, { overdue: false })?.key).toBe(
        'tasks.due.tomorrow',
      );
      expect(dueLabel(open('2026-12-04'), earlyMorning, { overdue: false })?.key).toBe(
        'tasks.due.today',
      );
    });

    it('returns nothing when the due date cannot be read', () => {
      for (const dueDate of ['', 'soon', '2026-02-31']) {
        expect(dueLabel(open(dueDate), TODAY, { overdue: false })).toBeUndefined();
      }
    });
  });

  describe('for an overdue task', () => {
    it('says by how many days, singular for one', () => {
      expect(dueLabel(open('2026-12-03'), TODAY, { overdue: true })).toEqual({
        kind: 'overdue',
        key: 'tasks.due.overdue.one',
        params: { count: 1 },
      });
    });

    it('says by how many days, plural beyond one', () => {
      expect(dueLabel(open('2026-11-24'), TODAY, { overdue: true })).toEqual({
        kind: 'overdue',
        key: 'tasks.due.overdue.other',
        params: { count: 10 },
      });
    });

    it('never says "0 days late", even when the rule flags a task due today', () => {
      expect(dueLabel(open('2026-12-04'), TODAY, { overdue: true })).toEqual({
        kind: 'overdue',
        key: 'tasks.due.overdue.one',
        params: { count: 1 },
      });
    });

    it('uses the Arabic dual for two days', () => {
      expect(dueLabel(open('2026-12-02'), TODAY, { lang: 'ar', overdue: true })?.key).toBe(
        'tasks.due.overdue.two',
      );
    });

    it('shows a plain date for a past due date that the rule does not flag', () => {
      const label = dueLabel(open('2026-12-01'), TODAY, { overdue: false });

      expect(label?.kind).toBe('due');
      expect(label?.key).toBe('tasks.due.on');
      expect(label?.params).toEqual({
        date: new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(new Date(2026, 11, 1)),
      });
    });

    it('formats that plain date in the active language', () => {
      const label = dueLabel(open('2026-12-01'), TODAY, { lang: 'ar', overdue: false });

      expect(label?.params['date']).toBe(
        new Intl.DateTimeFormat('ar', { dateStyle: 'medium' }).format(new Date(2026, 11, 1)),
      );
    });
  });

  describe('for a completed task', () => {
    it('says "completed today"', () => {
      expect(dueLabel(done(isoDaysAgo(0)), TODAY)).toEqual({
        kind: 'completed',
        key: 'tasks.due.completedToday',
        params: {},
      });
    });

    it('says "completed yesterday"', () => {
      expect(dueLabel(done(isoDaysAgo(1)), TODAY)).toEqual({
        kind: 'completed',
        key: 'tasks.due.completedYesterday',
        params: {},
      });
    });

    it('counts the days since', () => {
      expect(dueLabel(done(isoDaysAgo(3)), TODAY)).toEqual({
        kind: 'completed',
        key: 'tasks.due.completedDaysAgo.other',
        params: { count: 3 },
      });
    });

    it('uses the Arabic dual for two days', () => {
      expect(dueLabel(done(isoDaysAgo(2)), TODAY, { lang: 'ar' })?.key).toBe(
        'tasks.due.completedDaysAgo.two',
      );
    });

    it('treats a completion in the future (a clock skew) as today', () => {
      expect(dueLabel(done(isoDaysAgo(-2)), TODAY)?.key).toBe('tasks.due.completedToday');
    });

    it('falls back to updatedAt for a row without completedAt', () => {
      expect(dueLabel(done(undefined, { updatedAt: isoDaysAgo(1) }), TODAY)?.key).toBe(
        'tasks.due.completedYesterday',
      );
      expect(dueLabel(done('', { updatedAt: isoDaysAgo(4) }), TODAY)).toMatchObject({
        key: 'tasks.due.completedDaysAgo.other',
        params: { count: 4 },
      });
    });

    it('falls back to a plain "completed" when no timestamp can be read', () => {
      expect(dueLabel(done(undefined, { updatedAt: 'garbage' }), TODAY)).toEqual({
        kind: 'completed',
        key: 'tasks.due.completed',
        params: {},
      });
      expect(dueLabel(done(undefined, { updatedAt: '' }), TODAY)?.key).toBe('tasks.due.completed');
    });

    it('is never reported as overdue, whatever the rule says', () => {
      expect(dueLabel(done(isoDaysAgo(0)), TODAY, { overdue: true })?.kind).toBe('completed');
    });
  });

  describe('when the caller does not say whether the task is overdue', () => {
    it.each(['2026-11-20', '2026-12-04', '2026-12-30'])(
      'asks the isOverdue rule about %s',
      (dueDate) => {
        const task = open(dueDate);

        const label = dueLabel(task, TODAY);

        expect(label?.kind === 'overdue').toBe(isOverdue(task, TODAY));
      },
    );
  });
});
