/**
 * The public face of the tasks feature: what the rest of the app may import, and nothing else.
 * Everything under `domain/`, `data/`, `state/`, `ui/` and `forms/` is private to the feature.
 *
 * - `provideTasks()` goes in `app.config.ts`, after `provideHttpClient()`. It binds the data
 *   adapter and core's ports (the activity feed, the shell's "New Task" action, the demo reset).
 * - `BoardPage` is what the dashboard embeds, `TaskListPage` is the `/tasks` route.
 * - `TaskStore` is the one source of tasks, filters and statistics, for the dashboard's cards;
 *   `TaskDialogService` opens the form and the delete question; `TaskEventsService` is the log
 *   behind the activity drawer.
 * - The types are the API's contract, which the demo backend serves as well.
 */
export { provideTasksData } from './data/provide-tasks-data';
export { provideTasks } from './provide-tasks';
export type {
  Assignee,
  Statistic,
  StatusFilter,
  Task,
  TaskDraft,
  TaskPriority,
  TaskStatus,
} from './domain/task';
export type { StatisticsResponse, TasksResponse } from './domain/task.model';
export type { TaskFilters } from './domain/task-search';
export type { TaskCounts, TaskStats } from './domain/task-stats';
export { BoardPage } from './pages/board-page/board-page';
export { TaskListPage } from './pages/task-list-page/task-list-page';
export { TaskEventsService } from './state/task-events.service';
export type { TaskEvent, TaskEventType } from './state/task-events.service';
export { TaskStore } from './state/task.store';
export { TaskDialogService } from './task-dialog.service';
