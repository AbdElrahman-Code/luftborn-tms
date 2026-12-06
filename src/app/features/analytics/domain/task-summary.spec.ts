import { summarize } from './task-summary';

describe('summarize', () => {
  it('turns the per-status counts and the overdue count into the numbers of the summary row', () => {
    expect(summarize({ todo: 6, in_progress: 5, done: 6 }, 4)).toEqual({
      total: 17,
      todo: 6,
      inProgress: 5,
      completed: 6,
      open: 11,
      overdue: 4,
      completionRate: 6 / 17,
      overdueShare: 4 / 11,
    });
  });

  it('counts the tasks that are not done as open', () => {
    expect(summarize({ todo: 1, in_progress: 2, done: 7 }, 0).open).toBe(3);
  });

  it('has no rates, and no NaN, when there are no tasks', () => {
    expect(summarize({ todo: 0, in_progress: 0, done: 0 }, 0)).toEqual({
      total: 0,
      todo: 0,
      inProgress: 0,
      completed: 0,
      open: 0,
      overdue: 0,
      completionRate: 0,
      overdueShare: 0,
    });
  });

  it('has no overdue share when everything is done, since nothing is open', () => {
    const summary = summarize({ todo: 0, in_progress: 0, done: 3 }, 0);

    expect(summary.completionRate).toBe(1);
    expect(summary.overdueShare).toBe(0);
  });
});
