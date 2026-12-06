import { Task, TASK_STATUSES, TaskStatus } from './task';

/**
 * Where each card sits inside its column: the task ids of every status, top to bottom.
 *
 * The API stores no position, so the order is a client-side overlay. A task missing from its list
 * (a new one, or one never dragged) is placed after the listed ones, in the order the API gave.
 */
export type TaskOrder = Readonly<Record<TaskStatus, readonly string[]>>;

/** Tasks grouped by workflow state, each group already in display order. */
export type TasksByStatus = Readonly<Record<TaskStatus, readonly Task[]>>;

/** No explicit order: every column shows its tasks in API order. */
export const EMPTY_ORDER: TaskOrder = { todo: [], in_progress: [], done: [] };

/** Arranges `items` by their position in `ids`; unlisted items follow, in their original order. */
export function sortByOrder<T extends { readonly id: string }>(
  items: readonly T[],
  ids: readonly string[],
): T[] {
  const rank = new Map(ids.map((id, position) => [id, position]));
  return items
    .map((item, original) => ({ item, key: rank.get(item.id) ?? ids.length + original }))
    .sort((a, b) => a.key - b.key)
    .map(({ item }) => item);
}

/**
 * `tasks` with the overdue ones first, each group keeping its order: the order a column starts in
 * before anything is dragged, as Figma draws it (the overdue card heads To Do and In Progress).
 */
export function overdueFirst<T extends { readonly id: string }>(
  tasks: readonly T[],
  overdueIds: ReadonlySet<string>,
): T[] {
  return [
    ...tasks.filter((task) => overdueIds.has(task.id)),
    ...tasks.filter((task) => !overdueIds.has(task.id)),
  ];
}

/** Splits `tasks` into the three columns and puts each column in display order. */
export function groupByStatus(tasks: readonly Task[], order: TaskOrder): TasksByStatus {
  const groups: Record<TaskStatus, Task[]> = { todo: [], in_progress: [], done: [] };
  for (const task of tasks) {
    groups[task.status].push(task);
  }
  return {
    todo: sortByOrder(groups.todo, order.todo),
    in_progress: sortByOrder(groups.in_progress, order.in_progress),
    done: sortByOrder(groups.done, order.done),
  };
}

/** Ids of every task in `status`, filters ignored, in display order. */
export function columnIds(tasks: readonly Task[], status: TaskStatus, order: TaskOrder): string[] {
  return sortByOrder(
    tasks.filter((task) => task.status === status),
    order[status],
  ).map((task) => task.id);
}

/** Where a card was dropped. */
export interface Placement {
  /** Every task, the moved one already carrying its new status. */
  readonly tasks: readonly Task[];
  readonly order: TaskOrder;
  readonly taskId: string;
  /** The column the card lands in. */
  readonly status: TaskStatus;
  /** Ids shown in that column right now (filters applied), top to bottom. */
  readonly visibleIds: readonly string[];
  /**
   * Final position among the visible cards once the moved one is taken out of the list, which is
   * what the CDK's `currentIndex` means. Omit it to drop the card at the end of the column.
   */
  readonly index?: number;
}

/**
 * The order after dropping a card.
 *
 * Positions are given among the cards the user can see, but the stored order also covers the
 * cards hidden by a filter, so the visible position is translated into one next to a visible
 * neighbour. The result lists every task of every column, so the order is fully materialised.
 */
export function placeTask({
  tasks,
  order,
  taskId,
  status,
  visibleIds,
  index,
}: Placement): TaskOrder {
  const next: Record<TaskStatus, string[]> = { todo: [], in_progress: [], done: [] };
  for (const column of TASK_STATUSES) {
    next[column] = columnIds(tasks, column, order).filter((id) => id !== taskId);
  }

  const column = next[status];
  const visible = visibleIds.filter((id) => id !== taskId);
  let at = column.length;
  if (index !== undefined && visible.length > 0) {
    const position = Math.min(Math.max(index, 0), visible.length);
    const before = position < visible.length;
    // Land just before the visible card that will follow, or just after the last visible one.
    const neighbour = column.indexOf(before ? visible[position] : visible[visible.length - 1]);
    if (neighbour !== -1) {
      at = before ? neighbour : neighbour + 1;
    }
  }
  column.splice(at, 0, taskId);
  return next;
}

/** The order without `taskId`, for a deleted task. */
export function removeFromOrder(order: TaskOrder, taskId: string): TaskOrder {
  return {
    todo: order.todo.filter((id) => id !== taskId),
    in_progress: order.in_progress.filter((id) => id !== taskId),
    done: order.done.filter((id) => id !== taskId),
  };
}

/**
 * Puts `taskId` back where `previous` had it, for undoing a move or a delete.
 *
 * Only that one card is touched: it is taken out of whichever list holds it in `current` and
 * re-inserted at its old position (clamped to the list), so changes made to other cards in the
 * meantime survive. A card that `previous` did not list simply stays unlisted.
 */
export function restoreInOrder(current: TaskOrder, previous: TaskOrder, taskId: string): TaskOrder {
  const restore = (status: TaskStatus): string[] => {
    const without = current[status].filter((id) => id !== taskId);
    const was = previous[status].indexOf(taskId);
    if (was !== -1) {
      without.splice(Math.min(was, without.length), 0, taskId);
    }
    return without;
  };
  return { todo: restore('todo'), in_progress: restore('in_progress'), done: restore('done') };
}

/**
 * Reads an order out of untrusted JSON (what localStorage handed back). Anything malformed
 * degrades to "no explicit order" for that column instead of throwing.
 */
export function parseOrder(raw: unknown): TaskOrder {
  if (typeof raw !== 'object' || raw === null) {
    return EMPTY_ORDER;
  }
  const record = raw as Record<string, unknown>;
  const idsOf = (status: TaskStatus): string[] => {
    const value = record[status];
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : [];
  };
  return { todo: idsOf('todo'), in_progress: idsOf('in_progress'), done: idsOf('done') };
}
