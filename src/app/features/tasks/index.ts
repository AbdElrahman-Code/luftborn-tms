/**
 * The public face of the tasks feature: what the rest of the app may import, and nothing else.
 * Everything under `domain/`, `data/`, `state/`, `ui/` and `forms/` is private to the feature.
 *
 * - `provideTasksData()` goes in `app.config.ts`, after `provideHttpClient()`.
 * - `BoardPage` is what the dashboard embeds, `TaskListPage` is the `/tasks` route.
 * - `TaskStore` is the one source of tasks, filters and statistics for the header search, the
 *   dashboard's cards and the settings reset; `TaskDialogService` opens the form and the delete
 *   question; `TaskEventsService.events` feeds the activity drawer.
 */
export { provideTasksData } from './data/provide-tasks-data';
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
