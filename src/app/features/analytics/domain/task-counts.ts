/*
 * The aggregates behind the charts. They are pure functions of what they are given, and they read
 * tasks through the smallest shape they need (`{ status }`, `{ priority }`), so a `Task` of the
 * tasks feature fits without this folder importing it: a domain file imports only domain files.
 */

/** The workflow states of a task, in the order of the board's columns. */
export const STATUS_ORDER = ['todo', 'in_progress', 'done'] as const;

/** The priorities, highest first. */
export const PRIORITY_ORDER = ['high', 'medium', 'low'] as const;

export type StatusKey = (typeof STATUS_ORDER)[number];
export type PriorityKey = (typeof PRIORITY_ORDER)[number];

/** How many tasks are in each workflow state. Every state is there, with 0 when it is empty. */
export type StatusCounts = Readonly<Record<StatusKey, number>>;

/** How many tasks have each priority. Every priority is there, with 0 when none has it. */
export type PriorityCounts = Readonly<Record<PriorityKey, number>>;

/** Counts `values` under each of `keys`; a value that is not one of the keys is not counted. */
function tally<Key extends string>(
  keys: readonly Key[],
  values: readonly string[],
): Record<Key, number> {
  const counts = Object.fromEntries(keys.map((key) => [key, 0])) as Record<Key, number>;
  for (const value of values) {
    if (Object.hasOwn(counts, value)) {
      counts[value as Key] += 1;
    }
  }
  return counts;
}

/** Tasks per workflow state, every state included. */
export function countByStatus(tasks: readonly { readonly status: StatusKey }[]): StatusCounts {
  return tally(
    STATUS_ORDER,
    tasks.map((task) => task.status),
  );
}

/** Tasks per priority, every priority included. */
export function countByPriority(
  tasks: readonly { readonly priority: PriorityKey }[],
): PriorityCounts {
  return tally(
    PRIORITY_ORDER,
    tasks.map((task) => task.priority),
  );
}

/** `part` as a fraction of `whole`, from 0 to 1; 0 when there is no whole to take a share of. */
export function shareOf(part: number, whole: number): number {
  return whole > 0 ? part / whole : 0;
}
