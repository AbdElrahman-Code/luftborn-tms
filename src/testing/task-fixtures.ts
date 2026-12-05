import { Assignee, Task, TaskDraft } from '../app/features/tasks/domain/task';

/** Three of the seed data's people, so tests read like the real app. */
export const JOHN: Assignee = {
  id: 'user-001',
  name: 'John Doe',
  avatar: 'JD',
  email: 'john.doe@company.com',
};
export const SARAH: Assignee = {
  id: 'user-002',
  name: 'Sarah Smith',
  avatar: 'SS',
  email: 'sarah.smith@company.com',
};
export const MIKE: Assignee = {
  id: 'user-003',
  name: 'Mike Johnson',
  avatar: 'MJ',
  email: 'mike.johnson@company.com',
};

export const USERS: readonly Assignee[] = [JOHN, SARAH, MIKE];

/** A valid task; override only what the test cares about. */
export function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 'task-001',
    title: 'Design new homepage layout',
    description: 'Create wireframes and mockups for the new homepage redesign',
    status: 'todo',
    priority: 'high',
    dueDate: '2026-12-06',
    assignee: JOHN,
    tags: ['Design'],
    createdAt: '2026-12-02T13:00:00.000Z',
    updatedAt: '2026-12-04T13:00:00.000Z',
    ...overrides,
  };
}

/**
 * Six tasks that exercise every column, priority and assignee. In API order:
 * `task-1` and `task-2` are To Do, `task-3` and `task-4` In Progress, `task-5` and `task-6` Done.
 */
export function makeTasks(): Task[] {
  return [
    makeTask({ id: 'task-1', title: 'Prepare Q4 budget report', priority: 'high' }),
    makeTask({
      id: 'task-2',
      title: 'Update documentation',
      description: 'Review the API docs for the v2 release',
      priority: 'medium',
      assignee: SARAH,
      tags: ['Documentation'],
    }),
    makeTask({
      id: 'task-3',
      title: 'Implement user authentication',
      status: 'in_progress',
      priority: 'high',
      assignee: JOHN,
      tags: ['Backend', 'Security'],
    }),
    makeTask({
      id: 'task-4',
      title: 'Optimize database queries',
      status: 'in_progress',
      priority: 'low',
      assignee: MIKE,
      tags: ['Performance'],
    }),
    makeTask({
      id: 'task-5',
      title: 'Fix critical login bug',
      status: 'done',
      priority: 'high',
      assignee: SARAH,
      completedAt: '2026-12-04T09:00:00.000Z',
    }),
    makeTask({
      id: 'task-6',
      title: 'Setup CI/CD pipeline',
      status: 'done',
      priority: 'medium',
      assignee: MIKE,
      completedAt: '2026-12-03T09:00:00.000Z',
    }),
  ];
}

/** What saving `task` unchanged would send, with optional edits on top. */
export function draftOf(task: Task, changes: Partial<TaskDraft> = {}): TaskDraft {
  const draft: TaskDraft = {
    title: task.title,
    description: task.description,
    status: task.status,
    priority: task.priority,
    dueDate: task.dueDate,
    assignee: task.assignee,
    tags: [...task.tags],
  };
  if (task.completedAt !== undefined) {
    draft.completedAt = task.completedAt;
  }
  return { ...draft, ...changes };
}
