/** The index of the last page of `length` items, `0` when there are none. */
export function lastPageIndex(length: number, pageSize: number): number {
  return pageSize > 0 ? Math.max(0, Math.ceil(length / pageSize) - 1) : 0;
}

/** `pageIndex` held to the pages that exist, so a page that has emptied shows the last one. */
export function clampPageIndex(pageIndex: number, length: number, pageSize: number): number {
  return Math.min(Math.max(0, pageIndex), lastPageIndex(length, pageSize));
}

/** The items of one page; a short last page, or an empty one past the end, is not an error. */
export function pageOf<T>(items: readonly T[], pageIndex: number, pageSize: number): T[] {
  const start = Math.max(0, pageIndex) * pageSize;
  return items.slice(start, start + pageSize);
}
