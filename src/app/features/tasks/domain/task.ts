/**
 * The task domain's vocabulary. The API's shapes are declared in `task.model.ts` and re-exported
 * here, so every file in the feature imports them from one place.
 */
import { TaskStatus } from './task.model';

export type { Assignee, Statistic, Task, TaskDraft, TaskPriority, TaskStatus } from './task.model';
export { TASK_PRIORITIES, TASK_STATUSES } from './task.model';

/** What the status chips can select: one workflow state, or every task. */
export type StatusFilter = 'all' | TaskStatus;
