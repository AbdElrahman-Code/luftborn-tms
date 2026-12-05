import { Task, TaskDraft, TaskStatus } from './task';

/**
 * The `completedAt` a task saved with `status` must carry: set to `now` when it enters `done`,
 * kept while it stays there, and absent once it leaves.
 *
 * @param previous The task before the change; `undefined` for a task that is being created.
 */
export function resolveCompletedAt(
  status: TaskStatus,
  previous: Pick<Task, 'status' | 'completedAt'> | undefined,
  now: Date,
): string | undefined {
  if (status !== 'done') {
    return undefined;
  }
  return previous?.status === 'done' && previous.completedAt
    ? previous.completedAt
    : now.toISOString();
}

/** The task moved to `status`, with `completedAt` kept consistent. Returns `task` if unchanged. */
export function withStatus(task: Task, status: TaskStatus, now: Date = new Date()): Task {
  if (task.status === status) {
    return task;
  }
  return assignCompletedAt({ ...task, status }, resolveCompletedAt(status, task, now));
}

/** The draft with `completedAt` brought in line with its status, ready to be saved over `previous`. */
export function completeDraft(draft: TaskDraft, previous: Task | undefined, now: Date): TaskDraft {
  return assignCompletedAt({ ...draft }, resolveCompletedAt(draft.status, previous, now));
}

/** Sets or removes `completedAt` on a fresh copy; an absent key, not `undefined`, means "not done". */
function assignCompletedAt<T extends { completedAt?: string }>(
  target: T,
  completedAt: string | undefined,
): T {
  if (completedAt === undefined) {
    delete target.completedAt;
  } else {
    target.completedAt = completedAt;
  }
  return target;
}

/** Whether saving `draft` over `task` changes anything besides the status. */
export function hasContentChanges(task: Task, draft: TaskDraft): boolean {
  return (
    task.title !== draft.title ||
    task.description !== draft.description ||
    task.priority !== draft.priority ||
    task.dueDate !== draft.dueDate ||
    task.assignee.id !== draft.assignee.id ||
    task.tags.length !== draft.tags.length ||
    task.tags.some((tag, position) => tag !== draft.tags[position])
  );
}
