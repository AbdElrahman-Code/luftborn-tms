import { clampPageIndex, lastPageIndex, pageOf } from './paging';

describe('paging', () => {
  describe('lastPageIndex', () => {
    it.each([
      [0, 10, 0],
      [1, 10, 0],
      [10, 10, 0],
      [11, 10, 1],
      [25, 10, 2],
      [30, 10, 2],
    ])('is the last page of %i items in pages of %i: %i', (length, pageSize, expected) => {
      expect(lastPageIndex(length, pageSize)).toBe(expected);
    });

    it('is the first page when the page size is not positive', () => {
      expect(lastPageIndex(25, 0)).toBe(0);
    });
  });

  describe('clampPageIndex', () => {
    it('keeps a page that exists', () => {
      expect(clampPageIndex(1, 25, 10)).toBe(1);
    });

    it('falls back to the last page when the page has emptied', () => {
      expect(clampPageIndex(2, 20, 10)).toBe(1);
    });

    it('never goes below the first page', () => {
      expect(clampPageIndex(-3, 25, 10)).toBe(0);
    });

    it('is the first page when there is nothing to show', () => {
      expect(clampPageIndex(4, 0, 10)).toBe(0);
    });
  });

  describe('pageOf', () => {
    const items = Array.from({ length: 25 }, (_, index) => index);

    it('takes a full page', () => {
      expect(pageOf(items, 1, 10)).toEqual([10, 11, 12, 13, 14, 15, 16, 17, 18, 19]);
    });

    it('takes a short last page', () => {
      expect(pageOf(items, 2, 10)).toEqual([20, 21, 22, 23, 24]);
    });

    it('is empty past the end', () => {
      expect(pageOf(items, 3, 10)).toEqual([]);
    });

    it('reads a negative page as the first', () => {
      expect(pageOf(items, -1, 3)).toEqual([0, 1, 2]);
    });

    it('does not change the items it is given', () => {
      const copy = [...items];

      pageOf(items, 0, 5);

      expect(items).toEqual(copy);
    });
  });
});
