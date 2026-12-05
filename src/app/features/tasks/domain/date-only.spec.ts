import { daysBetween, formatDateOnly, isSameDay, parseDateOnly } from './date-only';

describe('date-only helpers', () => {
  describe('parseDateOnly', () => {
    it('builds local midnight of the given day', () => {
      const date = parseDateOnly('2026-12-04');

      expect(date).toBeDefined();
      expect(date?.getFullYear()).toBe(2026);
      expect(date?.getMonth()).toBe(11);
      expect(date?.getDate()).toBe(4);
      expect([date?.getHours(), date?.getMinutes(), date?.getSeconds()]).toEqual([0, 0, 0]);
    });

    it('accepts a leap day only in a leap year', () => {
      expect(parseDateOnly('2024-02-29')?.getDate()).toBe(29);
      expect(parseDateOnly('2026-02-29')).toBeUndefined();
    });

    it('does not mistake a two-digit year for 19xx', () => {
      expect(parseDateOnly('0099-01-01')?.getFullYear()).toBe(99);
    });

    it.each(['2026-02-31', '2026-04-31', '2026-13-01', '2026-00-10', '2026-01-00', '2026-01-32'])(
      'rejects the impossible date %s instead of rolling it over',
      (value) => {
        expect(parseDateOnly(value)).toBeUndefined();
      },
    );

    it.each([
      '',
      'tomorrow',
      '2026-1-5',
      '26-01-05',
      '2026-12-04T10:00:00Z',
      ' 2026-12-04',
      '2026/12/04',
    ])('rejects text that is not YYYY-MM-DD: %j', (value) => {
      expect(parseDateOnly(value)).toBeUndefined();
    });
  });

  describe('formatDateOnly', () => {
    it('pads month and day to two digits', () => {
      expect(formatDateOnly(new Date(2026, 0, 5))).toBe('2026-01-05');
      expect(formatDateOnly(new Date(2026, 11, 14))).toBe('2026-12-14');
    });

    it('pads the year to four digits', () => {
      const date = new Date(2000, 0, 1);
      date.setFullYear(99, 5, 7);

      expect(formatDateOnly(date)).toBe('0099-06-07');
    });

    it('uses the local day, whatever the time of day is', () => {
      expect(formatDateOnly(new Date(2026, 11, 4, 0, 0, 1))).toBe('2026-12-04');
      expect(formatDateOnly(new Date(2026, 11, 4, 23, 59, 59))).toBe('2026-12-04');
    });

    it('round-trips with parseDateOnly', () => {
      const date = parseDateOnly('2027-03-09');

      expect(date && formatDateOnly(date)).toBe('2027-03-09');
    });
  });

  describe('daysBetween', () => {
    it('is zero for two moments of the same day', () => {
      expect(daysBetween(new Date(2026, 11, 4, 0, 5), new Date(2026, 11, 4, 23, 55))).toBe(0);
    });

    it('counts calendar days, not 24-hour spans', () => {
      // 23:55 to 00:05 is ten minutes, and still the next day.
      expect(daysBetween(new Date(2026, 11, 4, 23, 55), new Date(2026, 11, 5, 0, 5))).toBe(1);
    });

    it('is negative when the second date is earlier', () => {
      expect(daysBetween(new Date(2026, 11, 10), new Date(2026, 11, 4))).toBe(-6);
    });

    it('crosses month and year boundaries', () => {
      expect(daysBetween(new Date(2026, 11, 30), new Date(2027, 0, 2))).toBe(3);
      expect(daysBetween(new Date(2026, 0, 31), new Date(2026, 1, 1))).toBe(1);
    });

    it('counts the leap day', () => {
      expect(daysBetween(new Date(2024, 1, 28), new Date(2024, 2, 1))).toBe(2);
      expect(daysBetween(new Date(2026, 1, 28), new Date(2026, 2, 1))).toBe(1);
    });

    it('is not skewed by a daylight-saving change', () => {
      // Whichever zone the tests run in, a week of calendar days is seven days.
      for (const start of [new Date(2026, 2, 25), new Date(2026, 9, 25), new Date(2026, 10, 1)]) {
        const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7);

        expect(daysBetween(start, end)).toBe(7);
      }
    });
  });

  describe('isSameDay', () => {
    it('is true within a day and false across midnight', () => {
      expect(isSameDay(new Date(2026, 11, 4, 1), new Date(2026, 11, 4, 22))).toBe(true);
      expect(isSameDay(new Date(2026, 11, 4, 23, 59), new Date(2026, 11, 5, 0, 1))).toBe(false);
    });
  });
});
