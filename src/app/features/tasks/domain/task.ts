/**
 * The task domain's vocabulary.
 *
 * The types still live in `src/app/models` and are re-exported here, so every file in the feature
 * imports them from one place. Moving the models into the domain later only changes this file.
 */
import { TaskStatus } from '../../../models/task.model';

export type {
  Assignee,
  Statistic,
  Task,
  TaskDraft,
  TaskPriority,
  TaskStatus,
} from '../../../models/task.model';
export { TASK_PRIORITIES, TASK_STATUSES } from '../../../models/task.model';

/** What the status chips can select: one workflow state, or every task. */
export type StatusFilter = 'all' | TaskStatus;
