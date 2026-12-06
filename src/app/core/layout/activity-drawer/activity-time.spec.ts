import { countUnread, relativeTime } from './activity-time';

describe('relativeTime', () => {
  const now = new Date('2026-12-06T12:00:00.000Z');
  const ago = (seconds: number): string => new Date(now.getTime() - seconds * 1000).toISOString();

  it.each([
    [0, 'now'],
    [59, 'now'],
    [60, '1 minute ago'],
    [5 * 60 + 30, '5 minutes ago'],
    [3600, '1 hour ago'],
    [3 * 3600, '3 hours ago'],
    [24 * 3600, 'yesterday'],
    [3 * 24 * 3600, '3 days ago'],
  ])('words %i seconds ago as "%s" in English', (seconds, text) => {
    expect(relativeTime(ago(seconds), now, 'en')).toBe(text);
  });

  it('never speaks of the future when the clock is a little behind', () => {
    expect(relativeTime(ago(-5), now, 'en')).toBe('now');
  });

  it('words it in Arabic for Arabic', () => {
    const text = relativeTime(ago(3 * 3600), now, 'ar');

    expect(text).toBe(new Intl.RelativeTimeFormat('ar', { numeric: 'auto' }).format(-3, 'hour'));
    expect(text).toMatch(/[؀-ۿ]/);
  });
});

describe('countUnread', () => {
  const events = [{ id: 'e3' }, { id: 'e2' }, { id: 'e1' }];

  it('counts everything when nothing was seen yet', () => {
    expect(countUnread(events, null)).toBe(3);
  });

  it('counts the events newer than the last one seen', () => {
    expect(countUnread(events, 'e3')).toBe(0);
    expect(countUnread(events, 'e1')).toBe(2);
  });

  it('counts everything when the seen event is gone from the log', () => {
    expect(countUnread(events, 'e0')).toBe(3);
    expect(countUnread([], 'e0')).toBe(0);
  });
});
