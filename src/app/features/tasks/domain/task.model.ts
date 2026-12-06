/**
 * Domain types for the Task Management Dashboard.
 *
 * The shapes follow `senior-frontend-test/DATA_README.md`; the literal unions are derived from
 * the const arrays below so the dropdown option lists can never drift from the types.
 */

/** Workflow states in board-column order. */
export const TASK_STATUSES = ['todo', 'in_progress', 'done'] as const;

/** Priorities, highest first (the order used for sorting and for filter dropdowns). */
export const TASK_PRIORITIES = ['high', 'medium', 'low'] as const;

export type TaskStatus = (typeof TASK_STATUSES)[number];
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

/** Whether a statistic's change is good, bad or neutral (drives the card colour). */
export type ChangeType = 'positive' | 'negative' | 'neutral';

export interface Assignee {
  id: string;
  name: string;
  /** Initials rendered inside the avatar circle, e.g. `JD`. */
  avatar: string;
  email: string;
}

export interface Task {
  /** Server-assigned, `task-###`. */
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  /** Calendar date as `YYYY-MM-DD` (no time, no time zone). */
  dueDate: string;
  /**
   * Hint present on some seeded rows. The client recomputes overdue-ness with `isOverdue()`
   * and ignores this value.
   */
  isOverdue?: boolean;
  /** ISO timestamp, set while `status === 'done'` and absent otherwise. */
  completedAt?: string;
  assignee: Assignee;
  tags: string[];
  /** ISO timestamp, assigned by the server on creation. */
  createdAt: string;
  /** ISO timestamp, refreshed by the server on every update. */
  updatedAt: string;
}

/** Envelope used by the brief's `tasks.json`. */
export interface TasksResponse {
  tasks: Task[];
  meta: {
    totalCount: number;
    lastUpdated: string;
  };
}

/** Payload for creating a task: everything the server does not assign itself. */
export type TaskDraft = Omit<Task, 'id' | 'createdAt' | 'updatedAt'>;

export interface Statistic {
  id: string;
  title: string;
  icon: string;
  value: number;
  /** Signed delta text, e.g. `+12`. */
  change: string;
  /** What the delta is measured against, e.g. `this week`. */
  changeLabel: string;
  changeType: ChangeType;
  /** Accent colour as a hex string. */
  color: string;
}

/** Envelope used by the brief's `statistics.json`. */
export interface StatisticsResponse {
  statistics: Statistic[];
  lastUpdated: string;
}
