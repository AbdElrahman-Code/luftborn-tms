import { StatusFilter, Task, TaskPriority } from './task';

/** Everything the filter bar and the header search can narrow the task list by. */
export interface TaskFilters {
  readonly status: StatusFilter;
  readonly priority: TaskPriority | null;
  readonly assigneeId: string | null;
  readonly query: string;
}

/** The filters in their reset state. */
export const NO_FILTERS: TaskFilters = {
  status: 'all',
  priority: null,
  assigneeId: null,
  query: '',
};

/**
 * Lower-cases `value` and strips diacritics, so "Résumé" matches "resume" and Arabic text matches
 * with or without its short-vowel marks. Decomposing to NFD turns every accented letter into the
 * base letter plus combining marks (Unicode category M), which the regex then drops. Arabic
 * letters that carry a hamza decompose the same way, so أ إ آ fold to ا, ؤ to و and ئ to ي: a
 * search for "احمد" finds "أحمد", which is how people type it.
 */
export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .toLowerCase();
}

/** Whether any filter, including a non-blank search query, is narrowing the list. */
export function isFiltering(filters: TaskFilters): boolean {
  return (
    filters.status !== 'all' ||
    filters.priority !== null ||
    filters.assigneeId !== null ||
    normalizeText(filters.query).trim() !== ''
  );
}

/**
 * The searchable text of every task (title and description, normalised), keyed by task id.
 * Build it once per task list rather than once per keystroke.
 */
export function buildSearchIndex(tasks: readonly Task[]): ReadonlyMap<string, string> {
  return new Map(
    tasks.map((task) => [task.id, normalizeText(`${task.title} ${task.description}`)]),
  );
}

/**
 * The tasks that satisfy every filter, in their original order.
 *
 * The search is case- and diacritic-insensitive and looks in the title and the description. A
 * multi-word query matches when every word occurs somewhere in that text, in any order.
 *
 * @param index Result of {@link buildSearchIndex} for the same `tasks`; computed here if omitted.
 */
export function filterTasks(
  tasks: readonly Task[],
  filters: TaskFilters,
  index: ReadonlyMap<string, string> = buildSearchIndex(tasks),
): Task[] {
  const words = normalizeText(filters.query).split(/\s+/).filter(Boolean);

  return tasks.filter((task) => {
    if (filters.status !== 'all' && task.status !== filters.status) {
      return false;
    }
    if (filters.priority !== null && task.priority !== filters.priority) {
      return false;
    }
    if (filters.assigneeId !== null && task.assignee.id !== filters.assigneeId) {
      return false;
    }
    const text = index.get(task.id) ?? '';
    return words.every((word) => text.includes(word));
  });
}
