import { computed, inject, Injectable, linkedSignal, signal, Signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { DemoData } from '@core/state/demo-data';
import { SearchStore } from '@core/state/search.store';
import { NOW } from '@shared/utils/clock';

import { TaskGateway } from '../data/task-gateway';
import { completeDraft, hasContentChanges, withStatus } from '../domain/task-changes';
import {
  EMPTY_ORDER,
  groupByStatus,
  overdueFirst,
  placeTask,
  removeFromOrder,
  restoreInOrder,
  TaskOrder,
  TasksByStatus,
} from '../domain/task-order';
import {
  buildSearchIndex,
  filterTasks,
  isFiltering,
  NO_FILTERS,
  TaskFilters,
} from '../domain/task-search';
import {
  computeStats,
  countByStatus,
  overdueTaskIds,
  TaskCounts,
  TaskStats,
} from '../domain/task-stats';
import {
  Assignee,
  Statistic,
  StatusFilter,
  Task,
  TaskDraft,
  TaskPriority,
  TaskStatus,
} from '../domain/task';
import { readOrder, writeOrder } from './order-storage';
import { TaskEventsService } from './task-events.service';
import { TaskNotifier } from './task-notifier';

/**
 * The application facade of the tasks feature: what is loaded, what is filtered, and every change.
 *
 * It talks to the backend only through the {@link TaskGateway} port and delegates every rule
 * (search, grouping, ordering, statistics, `completedAt`) to the pure functions in `domain/`,
 * so what is left here is wiring: signals in, signals out.
 *
 * The list the screen shows is a working copy of the gateway's list. Optimistic edits go into the
 * copy, and the next list from the server replaces it, which is also how an edit is confirmed.
 *
 * - `moveTo` and `remove` are optimistic: the screen changes at once, and a failure undoes exactly
 *   that change and shows a snackbar.
 * - `create` and `update` wait for the server, because they run inside a dialog that shows the
 *   failure itself and stays open for a retry. They reject with the error and change nothing.
 * - The order of cards inside a column is client-side only, and persisted to localStorage.
 */
@Injectable({ providedIn: 'root' })
export class TaskStore {
  private readonly gateway = inject(TaskGateway);
  private readonly events = inject(TaskEventsService);
  private readonly notifier = inject(TaskNotifier);
  private readonly search = inject(SearchStore);
  /** The moment `completedAt` is stamped with; a test provides a fixed one. */
  private readonly now = inject(NOW);

  private readonly working = linkedSignal(() => this.gateway.tasks.value());
  /** The filters the store owns. The search text is the header's, see {@link SearchStore}. */
  private readonly filterState = signal<Omit<TaskFilters, 'query'>>(NO_FILTERS);
  private readonly order = signal<TaskOrder>(readOrder());

  constructor() {
    // "Reset demo data" restored the seed on the server side: drop the dragged positions, which
    // belong to tasks that may no longer exist, and fetch the restored list.
    inject(DemoData, { optional: true })?.onReset(() => {
      this.clearOrder();
      this.reload();
    });
  }

  // ---- data ----

  /** Every task, including optimistic edits that the server has not confirmed yet. */
  readonly tasks: Signal<readonly Task[]> = this.working.asReadonly();

  /** Everyone a task can be assigned to. */
  readonly users: Signal<readonly Assignee[]> = this.gateway.users.value;

  /** The API's statistics; only their change text is used, the counts come from {@link stats}. */
  readonly statistics: Signal<readonly Statistic[]> = this.gateway.statistics.value;

  /** True while there is nothing to show yet: the first load, or a retry after a failure. */
  readonly loading = computed(() => this.gateway.tasks.isLoading() && !this.gateway.tasks.loaded());

  /**
   * The same for the people: nothing to show yet, on the first load or a retry after a failure.
   * It is apart from {@link loading} because the board and the dashboard need only the tasks and
   * must not wait for the people; a page that lists people waits for both.
   */
  readonly usersLoading = computed(
    () => this.gateway.users.isLoading() && !this.gateway.users.loaded(),
  );

  /** Why the data could not be loaded; hidden while a retry is under way. */
  readonly error: Signal<Error | undefined> = computed(() =>
    this.loading() ? undefined : (this.gateway.tasks.error() ?? this.gateway.users.error()),
  );

  // ---- filters ----

  /** All four filters at once. */
  readonly filters: Signal<TaskFilters> = computed(() => ({
    ...this.filterState(),
    query: this.search.debouncedQuery(),
  }));
  readonly status: Signal<StatusFilter> = computed(() => this.filterState().status);
  readonly priority: Signal<TaskPriority | null> = computed(() => this.filterState().priority);
  readonly assigneeId: Signal<string | null> = computed(() => this.filterState().assigneeId);

  /**
   * The search text the list is filtered by: the header's search box, once typing has paused
   * (see {@link SearchStore.debouncedQuery}).
   */
  readonly query: Signal<string> = computed(() => this.filters().query);

  /** Whether anything, search text included, narrows the list; "Clear filters" shows then. */
  readonly hasActiveFilters = computed(() => isFiltering(this.filters()));

  // ---- derived ----

  private readonly searchIndex = computed(() => buildSearchIndex(this.tasks()));

  /** The tasks that pass every filter, in API order. */
  readonly filteredTasks: Signal<readonly Task[]> = computed(() =>
    filterTasks(this.tasks(), this.filters(), this.searchIndex()),
  );

  /**
   * The filtered tasks per column, in the order the cards are shown: the dragged order, and for
   * cards never dragged the API order with the overdue ones first.
   */
  readonly byStatus: Signal<TasksByStatus> = computed(() =>
    groupByStatus(overdueFirst(this.filteredTasks(), this.overdueIds()), this.order()),
  );

  /** How many filtered tasks each column holds, and how many there are in all. */
  readonly counts: Signal<TaskCounts> = computed(() => countByStatus(this.filteredTasks()));

  /** The dashboard numbers, over every task whatever the filters say. */
  readonly stats: Signal<TaskStats> = computed(() => computeStats(this.tasks()));

  /** Ids of the overdue tasks, for the cards and rows that flag them. Filters do not apply. */
  readonly overdueIds: Signal<ReadonlySet<string>> = computed(() => overdueTaskIds(this.tasks()));

  // ---- filter actions ----

  setStatus(status: StatusFilter): void {
    this.filterState.update((filters) => ({ ...filters, status }));
  }

  setPriority(priority: TaskPriority | null): void {
    this.filterState.update((filters) => ({ ...filters, priority }));
  }

  setAssignee(assigneeId: string | null): void {
    this.filterState.update((filters) => ({ ...filters, assigneeId }));
  }

  /** Puts `query` in the header's search box and filters by it at once. */
  setQuery(query: string): void {
    this.search.set(query);
  }

  /** Resets the status, priority and assignee, and empties the header's search box. */
  clearFilters(): void {
    this.filterState.set(NO_FILTERS);
    this.search.clear();
  }

  // ---- loading ----

  /** Fetches tasks, users and statistics again; the error banner's "Try again". */
  reload(): void {
    this.gateway.tasks.reload();
    this.gateway.users.reload();
    this.gateway.statistics.reload();
  }

  /** Forgets every dragged position, so columns go back to API order. */
  clearOrder(): void {
    this.setOrder(EMPTY_ORDER);
  }

  // ---- mutations ----

  /**
   * Creates a task and puts it at the bottom of its column.
   *
   * @throws The server's error. Nothing is changed locally in that case.
   */
  async create(draft: TaskDraft): Promise<Task> {
    const created = await firstValueFrom(
      this.gateway.create(completeDraft(draft, undefined, this.now())),
    );
    this.working.update((tasks) => [...tasks, created]);
    this.events.record({ type: 'created', taskId: created.id, title: created.title });
    return created;
  }

  /**
   * Saves the edited fields of a task. A changed status sends the card to the bottom of its new
   * column, and `completedAt` follows the status.
   *
   * @throws The server's error. Nothing is changed locally in that case.
   */
  async update(id: string, draft: TaskDraft): Promise<Task> {
    const previous = this.tasks().find((task) => task.id === id);
    const saved = await firstValueFrom(
      this.gateway.update(id, completeDraft(draft, previous, this.now())),
    );
    this.working.update((tasks) => tasks.map((task) => (task.id === id ? saved : task)));

    if (!previous || hasContentChanges(previous, draft)) {
      this.events.record({ type: 'updated', taskId: id, title: saved.title });
    }
    if (previous && previous.status !== saved.status) {
      this.setOrder(
        placeTask({
          tasks: overdueFirst(this.tasks(), this.overdueIds()),
          order: this.order(),
          taskId: id,
          status: saved.status,
          visibleIds: [],
        }),
      );
      this.events.record({
        type: 'moved',
        taskId: id,
        title: saved.title,
        from: previous.status,
        to: saved.status,
      });
    }
    return saved;
  }

  /**
   * Deletes a task. The card disappears at once; if the server refuses, it comes back where it
   * was and a snackbar says why.
   *
   * @returns Whether the server confirmed the deletion.
   */
  async remove(id: string): Promise<boolean> {
    const index = this.tasks().findIndex((task) => task.id === id);
    if (index === -1) {
      return false;
    }
    const task = this.tasks()[index];
    const previousOrder = this.order();
    const appliedOrder = removeFromOrder(previousOrder, id);

    this.working.update((tasks) => tasks.filter((candidate) => candidate.id !== id));
    this.setOrder(appliedOrder);

    try {
      await firstValueFrom(this.gateway.remove(id), { defaultValue: undefined });
    } catch (error) {
      // A fresh list from the server may have brought the task back already.
      if (!this.tasks().some((candidate) => candidate.id === id)) {
        this.working.update((tasks) => [...tasks.slice(0, index), task, ...tasks.slice(index)]);
        this.undoOrder(appliedOrder, previousOrder, id);
      }
      void this.notifier.showError('snackbar.deleteFailed', { title: task.title }, error);
      return false;
    }
    this.events.record({ type: 'deleted', taskId: id, title: task.title });
    return true;
  }

  /**
   * Moves a card to a column, optionally to a position in it. The card moves at once; if the
   * server refuses the new status, the card returns to where it was and a snackbar says why.
   * Reordering inside a column never reaches the server: positions are client-side only.
   *
   * @param index Final position among the cards currently shown in the column once the moved
   *   card is out of the way (the CDK's `currentIndex`). Omit it to append to the column.
   * @returns Whether the move stuck (`false` for an unknown task or a refused status change).
   */
  async moveTo(taskId: string, status: TaskStatus, index?: number): Promise<boolean> {
    const task = this.tasks().find((candidate) => candidate.id === taskId);
    if (!task) {
      return false;
    }
    const previousOrder = this.order();
    const moved = withStatus(task, status, this.now());

    if (moved !== task) {
      this.working.update((tasks) =>
        tasks.map((candidate) => (candidate.id === taskId ? moved : candidate)),
      );
    }
    const appliedOrder = placeTask({
      tasks: overdueFirst(this.tasks(), this.overdueIds()),
      order: previousOrder,
      taskId,
      status,
      visibleIds: this.byStatus()[status].map((candidate) => candidate.id),
      index,
    });
    this.setOrder(appliedOrder);
    if (moved === task) {
      return true;
    }

    try {
      await firstValueFrom(
        this.gateway.patchStatus(taskId, { status, completedAt: moved.completedAt ?? null }),
      );
    } catch (error) {
      // Undo only this change: if the card was changed again since (or a fresh list from the
      // server replaced it), whatever happened later owns its status and position.
      if (this.tasks().includes(moved)) {
        this.working.update((tasks) =>
          tasks.map((candidate) => (candidate === moved ? task : candidate)),
        );
        this.undoOrder(appliedOrder, previousOrder, taskId);
      }
      void this.notifier.showError('snackbar.moveFailed', { title: task.title }, error);
      return false;
    }
    this.events.record({
      type: 'moved',
      taskId,
      title: task.title,
      from: task.status,
      to: status,
    });
    return true;
  }

  private setOrder(order: TaskOrder): void {
    this.order.set(order);
    writeOrder(order);
  }

  /**
   * Takes back an order change that the server refused. When nothing else touched the order since,
   * the previous order is restored as it was; otherwise only the one card is put back, so the
   * other changes survive.
   */
  private undoOrder(applied: TaskOrder, previous: TaskOrder, taskId: string): void {
    this.setOrder(
      this.order() === applied ? previous : restoreInOrder(this.order(), previous, taskId),
    );
  }
}
