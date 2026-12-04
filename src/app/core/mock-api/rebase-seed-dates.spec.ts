import { Task } from '../../models/task.model';
import {
  addDaysToDateOnly,
  addDaysToTimestamp,
  calendarDaysBetween,
  rebaseTasks,
} from './rebase-seed-dates';

// Every date below is built from local-time parts, so the expectations hold in any time zone the
// tests happen to run in. Months are zero-based: 11 is December.
const SEEDED_AT = new Date(2026, 11, 4, 13, 7, 21, 369).toISOString();
const SIX_DAYS_LATER_MORNING = new Date(2026, 11, 10, 9, 0, 0);

const assignee = { id: 'user-001', name: 'John Doe', avatar: 'JD', email: 'john.doe@company.com' };

function task(overrides: Partial<Task> = {}): Task {
  return {
    id: 'task-001',
    title: 'Design new homepage layout',
    description: 'Create wireframes',
    status: 'todo',
    priority: 'high',
    dueDate: '2026-12-06',
    assignee,
    tags: ['Design'],
    createdAt: new Date(2026, 11, 2, 13, 7, 21, 369).toISOString(),
    updatedAt: new Date(2026, 11, 4, 13, 7, 21, 369).toISOString(),
    ...overrides,
  };
}

/** The wall-clock parts of a timestamp in local time, for asserting "same time, other day". */
function localParts(iso: string): number[] {
  const date = new Date(iso);
  return [
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    date.getHours(),
    date.getMinutes(),
    date.getSeconds(),
    date.getMilliseconds(),
  ];
}

describe('calendarDaysBetween', () => {
  it('is 0 for two moments on the same calendar day, however far apart', () => {
    expect(calendarDaysBetween(new Date(2026, 11, 4, 0, 0, 1), new Date(2026, 11, 4, 23, 59))).toBe(
      0,
    );
  });

  it('counts calendar days, not 24-hour blocks: 23:59 to 00:01 is one day', () => {
    expect(calendarDaysBetween(new Date(2026, 11, 4, 23, 59), new Date(2026, 11, 5, 0, 1))).toBe(1);
  });

  it('is negative when the target day is earlier', () => {
    expect(calendarDaysBetween(new Date(2026, 11, 10, 9), new Date(2026, 11, 4, 18))).toBe(-6);
  });

  it('spans month and year boundaries', () => {
    expect(calendarDaysBetween(new Date(2026, 11, 30, 12), new Date(2027, 0, 2, 12))).toBe(3);
  });

  it('is exact across a daylight-saving change, where a day is not 24 hours long', () => {
    // 2026-03-29 is the European spring-forward date, 2026-03-08 the US one: in either zone
    // one of these days has 23 hours, and a plain division by 24 h would be off.
    expect(calendarDaysBetween(new Date(2026, 2, 7, 12), new Date(2026, 2, 31, 12))).toBe(24);
  });
});

describe('addDaysToDateOnly', () => {
  it.each([
    ['2026-12-06', 6, '2026-12-12'],
    ['2026-12-31', 1, '2027-01-01'],
    ['2026-03-01', -1, '2026-02-28'],
    ['2028-02-28', 1, '2028-02-29'],
    ['2026-12-06', 0, '2026-12-06'],
    ['2026-12-06', -400, '2025-11-01'],
  ])('%s moved by %i days is %s', (value, days, expected) => {
    expect(addDaysToDateOnly(value, days)).toBe(expected);
  });

  it.each(['', 'soon', '2026-12-06T10:00:00Z', '06/12/2026'])(
    'returns %j as it came, because it is not a date-only string',
    (value) => {
      expect(addDaysToDateOnly(value, 3)).toBe(value);
    },
  );
});

describe('addDaysToTimestamp', () => {
  it('moves the day and keeps the time on the wall clock', () => {
    const shifted = addDaysToTimestamp(new Date(2026, 11, 2, 13, 7, 21, 369).toISOString(), 6);

    expect(localParts(shifted)).toEqual([2026, 11, 8, 13, 7, 21, 369]);
  });

  it('keeps the wall-clock time across a daylight-saving change', () => {
    const shifted = addDaysToTimestamp(new Date(2026, 2, 7, 13, 0).toISOString(), 24);

    expect(localParts(shifted)).toEqual([2026, 2, 31, 13, 0, 0, 0]);
  });

  it('moves backwards for a negative number of days', () => {
    const shifted = addDaysToTimestamp(new Date(2026, 11, 2, 8, 30).toISOString(), -3);

    expect(localParts(shifted)).toEqual([2026, 10, 29, 8, 30, 0, 0]);
  });

  it.each(['', 'yesterday'])('returns %j as it came, because it is not a timestamp', (value) => {
    expect(addDaysToTimestamp(value, 2)).toBe(value);
  });
});

describe('rebaseTasks', () => {
  it('moves dueDate, createdAt and updatedAt by the days between the seed and today', () => {
    const [rebased] = rebaseTasks([task()], SEEDED_AT, SIX_DAYS_LATER_MORNING);

    expect(rebased.dueDate).toBe('2026-12-12');
    expect(localParts(rebased.createdAt)).toEqual([2026, 11, 8, 13, 7, 21, 369]);
    expect(localParts(rebased.updatedAt)).toEqual([2026, 11, 10, 13, 7, 21, 369]);
  });

  it('moves completedAt too, and only when the task has one', () => {
    const done = task({
      status: 'done',
      completedAt: new Date(2026, 11, 4, 13, 7, 21, 369).toISOString(),
    });

    const [open, completed] = rebaseTasks([task(), done], SEEDED_AT, SIX_DAYS_LATER_MORNING);

    expect(localParts(completed.completedAt as string)).toEqual([2026, 11, 10, 13, 7, 21, 369]);
    expect('completedAt' in open).toBe(false);
  });

  it('keeps every task at the same distance from "today" as on the seeding day', () => {
    // Seeded on 12-04: due two days ago, and due in two days. Today is 12-10.
    const overdue = task({ dueDate: '2026-12-02' });
    const upcoming = task({ dueDate: '2026-12-06' });

    const rebased = rebaseTasks([overdue, upcoming], SEEDED_AT, SIX_DAYS_LATER_MORNING);

    expect(rebased.map((t) => t.dueDate)).toEqual(['2026-12-08', '2026-12-12']);
  });

  it('moves a task completed on the seeding day onto today', () => {
    const [rebased] = rebaseTasks(
      [task({ status: 'done', completedAt: SEEDED_AT })],
      SEEDED_AT,
      SIX_DAYS_LATER_MORNING,
    );

    const completedOn = new Date(rebased.completedAt as string);
    expect(completedOn.getFullYear()).toBe(2026);
    expect(completedOn.getMonth()).toBe(11);
    expect(completedOn.getDate()).toBe(SIX_DAYS_LATER_MORNING.getDate());
  });

  it('does not depend on the time of day: one minute after midnight gives the same shift', () => {
    const justAfterMidnight = new Date(2026, 11, 10, 0, 1);

    const [rebased] = rebaseTasks([task()], SEEDED_AT, justAfterMidnight);

    expect(rebased.dueDate).toBe('2026-12-12');
  });

  it('moves dates backwards when the clock is before the seed', () => {
    const [rebased] = rebaseTasks([task()], SEEDED_AT, new Date(2026, 11, 1, 9));

    expect(rebased.dueDate).toBe('2026-12-03');
  });

  it('returns equal tasks untouched, down to the timestamp strings, when today is the seeding day', () => {
    const original = task({ createdAt: '2026-12-01T00:00:00Z' });

    const [rebased] = rebaseTasks([original], SEEDED_AT, new Date(2026, 11, 4, 22, 30));

    expect(rebased).toEqual(original);
  });

  it('leaves the dates alone when the seed timestamp is not valid', () => {
    const original = task();

    const [rebased] = rebaseTasks([original], 'not a date', SIX_DAYS_LATER_MORNING);

    expect(rebased).toEqual(original);
  });

  it('returns independent copies and never changes its input', () => {
    const original = task();
    const snapshot = structuredClone(original);

    const [rebased] = rebaseTasks([original], SEEDED_AT, SIX_DAYS_LATER_MORNING);
    rebased.assignee.name = 'Someone Else';
    rebased.tags.push('Mutated');

    expect(original).toEqual(snapshot);
  });

  it('uses the real clock when no "today" is given', () => {
    vi.useFakeTimers({ now: SIX_DAYS_LATER_MORNING, toFake: ['Date'] });
    try {
      const [rebased] = rebaseTasks([task()], SEEDED_AT);

      expect(rebased.dueDate).toBe('2026-12-12');
    } finally {
      vi.useRealTimers();
    }
  });
});
