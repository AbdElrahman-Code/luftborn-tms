import { isOverdue } from './task-rules';

describe('isOverdue', () => {
  // A fixed "now" late in the evening: code that compared UTC instants instead of local
  // calendar days would get some of these wrong in timezones away from UTC.
  const today = new Date(2026, 11, 4, 23, 30); // 4 Dec 2026, 23:30 local

  it('is true when the due date is before today and the task is not done', () => {
    expect(isOverdue({ dueDate: '2026-12-03', status: 'todo' }, today)).toBe(true);
    expect(isOverdue({ dueDate: '2026-11-20', status: 'in_progress' }, today)).toBe(true);
  });

  it('is false when the due date is today', () => {
    expect(isOverdue({ dueDate: '2026-12-04', status: 'todo' }, today)).toBe(false);
  });

  it('is false when the due date is in the future', () => {
    expect(isOverdue({ dueDate: '2026-12-05', status: 'todo' }, today)).toBe(false);
  });

  it('is false for a done task even when its due date has passed', () => {
    expect(isOverdue({ dueDate: '2026-12-01', status: 'done' }, today)).toBe(false);
  });

  it('compares calendar days in local time rather than UTC instants', () => {
    const justAfterMidnight = new Date(2026, 11, 4, 0, 1);
    const justBeforeMidnight = new Date(2026, 11, 4, 23, 59);
    expect(isOverdue({ dueDate: '2026-12-04', status: 'todo' }, justAfterMidnight)).toBe(false);
    expect(isOverdue({ dueDate: '2026-12-04', status: 'todo' }, justBeforeMidnight)).toBe(false);
    expect(isOverdue({ dueDate: '2026-12-03', status: 'todo' }, justAfterMidnight)).toBe(true);
  });

  it('handles month and year boundaries', () => {
    expect(isOverdue({ dueDate: '2026-11-30', status: 'todo' }, new Date(2026, 11, 1))).toBe(true);
    expect(isOverdue({ dueDate: '2026-12-31', status: 'todo' }, new Date(2027, 0, 1))).toBe(true);
  });

  it('is false for a missing or malformed due date', () => {
    expect(isOverdue({ dueDate: '', status: 'todo' }, today)).toBe(false);
    expect(isOverdue({ dueDate: '04/12/2026', status: 'todo' }, today)).toBe(false);
  });

  it('uses the injected `today` instead of the real clock', () => {
    const longAgo = new Date(2000, 0, 1);
    expect(isOverdue({ dueDate: '2026-12-03', status: 'todo' }, longAgo)).toBe(false);
  });

  it('defaults `today` to the real clock', () => {
    expect(isOverdue({ dueDate: '1999-01-01', status: 'todo' })).toBe(true);
  });
});
