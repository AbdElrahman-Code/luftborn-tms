import { makeTask } from '@testing/task-fixtures';
import { completedPerDay } from './completed-per-day';

/** Sunday 6 December 2026, mid-afternoon in the machine's own time zone. */
const TODAY = new Date(2026, 11, 6, 15, 30);

/** The instant `daysAgo` days before TODAY at `hour` o'clock local time, as the API writes it. */
function done(daysAgo: number, hour = 9): string {
  return new Date(2026, 11, 6 - daysAgo, hour, 0).toISOString();
}

function finished(daysAgo: number, hour?: number) {
  return makeTask({ status: 'done', completedAt: done(daysAgo, hour) });
}

const counts = (tasks: Parameters<typeof completedPerDay>[0], days?: number): number[] =>
  completedPerDay(tasks, TODAY, days).map((day) => day.count);

describe('completedPerDay', () => {
  it('returns the last seven days, oldest first, ending today', () => {
    const days = completedPerDay([], TODAY);

    expect(days).toHaveLength(7);
    expect(days.map((day) => [day.date.getMonth(), day.date.getDate()])).toEqual([
      [10, 30],
      [11, 1],
      [11, 2],
      [11, 3],
      [11, 4],
      [11, 5],
      [11, 6],
    ]);
  });

  it('gives each day as local midnight', () => {
    for (const day of completedPerDay([], TODAY)) {
      expect([day.date.getHours(), day.date.getMinutes(), day.date.getSeconds()]).toEqual([
        0, 0, 0,
      ]);
    }
  });

  it('counts the tasks finished on each day', () => {
    const tasks = [finished(0), finished(1), finished(1, 17), finished(3), finished(6)];

    expect(counts(tasks)).toEqual([1, 0, 0, 1, 0, 2, 1]);
  });

  it('puts a task on the day it was finished in local time, late in the evening included', () => {
    expect(counts([finished(2, 23)])).toEqual([0, 0, 0, 0, 1, 0, 0]);
  });

  it('leaves out what was finished before the window or after today', () => {
    expect(counts([finished(7), finished(30), finished(-1)])).toEqual([0, 0, 0, 0, 0, 0, 0]);
  });

  it('counts only tasks that are done, even if a reopened one kept its timestamp', () => {
    const reopened = makeTask({ status: 'in_progress', completedAt: done(0) });

    expect(counts([reopened, finished(0)])).toEqual([0, 0, 0, 0, 0, 0, 1]);
  });

  it('skips a done task without a finishing time, or with one it cannot read', () => {
    const missing = makeTask({ status: 'done' });
    const unreadable = makeTask({ status: 'done', completedAt: 'last tuesday' });

    expect(counts([missing, unreadable])).toEqual([0, 0, 0, 0, 0, 0, 0]);
  });

  it('can look back a different number of days', () => {
    expect(counts([finished(0), finished(2)], 3)).toEqual([1, 0, 1]);
    expect(completedPerDay([], TODAY, 14)).toHaveLength(14);
  });

  it('crosses a month boundary', () => {
    const early = new Date(2026, 0, 2, 12);
    const tasks = [
      makeTask({ status: 'done', completedAt: new Date(2025, 11, 31, 8).toISOString() }),
    ];

    const days = completedPerDay(tasks, early, 4);

    expect(
      days.map((day) => [day.date.getFullYear(), day.date.getMonth(), day.date.getDate()]),
    ).toEqual([
      [2025, 11, 30],
      [2025, 11, 31],
      [2026, 0, 1],
      [2026, 0, 2],
    ]);
    expect(days.map((day) => day.count)).toEqual([0, 1, 0, 0]);
  });
});
