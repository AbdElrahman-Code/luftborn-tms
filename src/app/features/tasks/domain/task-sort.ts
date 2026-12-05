import { parseDateOnly } from './date-only';
import { Task, TASK_PRIORITIES, TASK_STATUSES } from './task';

/** The columns of the list that can be sorted by. */
export const SORT_FIELDS = ['title', 'status', 'priority', 'assignee', 'dueDate'] as const;

export type SortField = (typeof SORT_FIELDS)[number];
export type SortDirection = 'asc' | 'desc';

/**
 * One column and a direction. "Not sorted", where tasks keep the order the API gave, is `null`
 * wherever a sort is passed around.
 */
export interface TaskSort {
  readonly field: SortField;
  readonly direction: SortDirection;
}

export function isSortField(value: string): value is SortField {
  return (SORT_FIELDS as readonly string[]).includes(value);
}

/**
 * Reads the column and direction a sortable table header reports (an empty direction means the
 * sort was cleared) into a {@link TaskSort}, or `null` for "not sorted".
 */
export function toTaskSort(active: string, direction: SortDirection | ''): TaskSort | null {
  return direction !== '' && isSortField(active) ? { field: active, direction } : null;
}

type SortKey = string | number | undefined;

/**
 * What each column sorts by. Titles and names are compared as text; the rest by position: a
 * status by its place in the workflow, a priority by urgency (so ascending puts "high" first),
 * and a due date by the day. `undefined` marks a value there is nothing to compare, such as an
 * unreadable date.
 */
const KEYS: Readonly<Record<SortField, (task: Task) => SortKey>> = {
  title: (task) => task.title,
  status: (task) => TASK_STATUSES.indexOf(task.status),
  priority: (task) => TASK_PRIORITIES.indexOf(task.priority),
  assignee: (task) => task.assignee.name,
  dueDate: (task) => parseDateOnly(task.dueDate)?.getTime(),
};

/**
 * The tasks ordered by `sort`, as a new array.
 *
 * Text is compared the way `lang` compares it, ignoring case and accents and reading digits as
 * numbers ("Task 2" before "Task 10"). Tasks that tie keep their original order whichever way the
 * sort runs, and one with nothing to compare goes last in both directions.
 *
 * @param sort `null` leaves the order as it was.
 */
export function sortTasks(tasks: readonly Task[], sort: TaskSort | null, lang = 'en'): Task[] {
  if (!sort) {
    return [...tasks];
  }
  const collator = new Intl.Collator(lang, { numeric: true, sensitivity: 'base' });
  const keyOf = KEYS[sort.field];
  const sign = sort.direction === 'asc' ? 1 : -1;

  return tasks
    .map((task, position) => ({ task, position, key: keyOf(task) }))
    .sort((a, b) => {
      if (a.key === undefined || b.key === undefined) {
        return (
          (a.key === undefined ? 1 : 0) - (b.key === undefined ? 1 : 0) || a.position - b.position
        );
      }
      const order =
        typeof a.key === 'string' && typeof b.key === 'string'
          ? collator.compare(a.key, b.key)
          : Number(a.key) - Number(b.key);
      return sign * order || a.position - b.position;
    })
    .map(({ task }) => task);
}
