import { Task } from './task';

/**
 * The single seam through which the feature reads the business rules that live outside of it.
 *
 * `isOverdue()` is defined in `core/utils/task-rules.ts`; everything here calls it from this
 * module, so relocating the rule into the domain later is a one-line change.
 */
export { isOverdue } from '../../../core/utils/task-rules';

/**
 * The shape of the overdue rule. Pure functions that need it take one as an argument (defaulting
 * to `isOverdue`), so a caller, a test for instance, can hand them a different rule.
 */
export type OverduePredicate = (task: Pick<Task, 'dueDate' | 'status'>, today: Date) => boolean;
