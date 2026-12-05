import { computed, inject, Signal } from '@angular/core';

import { delayedFlag } from '../../../shared/utils/delayed-flag';
import { Task, TaskDraft } from '../domain/task';
import { errorMessageKey } from '../state/task-errors';
import { TaskNotifier } from '../state/task-notifier';
import { TaskStore } from '../state/task.store';
import { TaskDialogService } from '../task-dialog.service';
import type { TaskMoveRequest } from '../ui/task-column/task-column';

/** What the board page and the list page have in common. See {@link injectTaskView}. */
export interface TaskView {
  readonly store: TaskStore;

  /** True once loading has taken long enough (300ms) that a skeleton is better than nothing. */
  readonly showSkeleton: Signal<boolean>;

  /**
   * The translation key (scope included) of why loading failed, or `undefined` while nothing is
   * wrong. The error is hidden while a retry is under way.
   */
  readonly loadErrorKey: Signal<string | undefined>;

  /** Whether the filters leave nothing to show, which is a different message from "no tasks". */
  readonly noMatches: Signal<boolean>;

  /** The search text without the spaces around it, `''` when there is none. */
  readonly queryText: Signal<string>;

  /** Opens the form for a new task, `defaults` filled in. */
  create(defaults?: Partial<TaskDraft>): void;
  edit(task: Task): void;
  remove(task: Task): void;

  /** Moves the task to `status` and says so, since the card disappears from where it was. */
  move(request: TaskMoveRequest): Promise<void>;
}

/**
 * The store, the dialogs, and the decisions both pages make the same way: what to show instead of
 * the tasks while they load, when they cannot load and when the filters match nothing, and what
 * the actions of a card or a row do. Call it in an injection context, such as a field initialiser.
 *
 * Pages are the only components that know the store and the dialog service; everything below
 * them is given inputs and reports outputs, and a page connects the two with this.
 */
export function injectTaskView(): TaskView {
  const store = inject(TaskStore);
  const dialogs = inject(TaskDialogService);
  const notifier = inject(TaskNotifier);

  return {
    store,
    showSkeleton: delayedFlag(store.loading),
    loadErrorKey: computed(() => {
      const error = store.error();
      return error ? `tasks.${errorMessageKey(error)}` : undefined;
    }),
    noMatches: computed(() => store.hasActiveFilters() && store.filteredTasks().length === 0),
    queryText: computed(() => store.query().trim()),

    create: (defaults) => void dialogs.openCreate(defaults),
    edit: (task) => void dialogs.openEdit(task),
    remove: (task) => void dialogs.confirmDelete(task),

    async move({ task, status }) {
      if (task.status === status) {
        return;
      }
      if (await store.moveTo(task.id, status)) {
        await notifier.show('snackbar.moved', {
          title: task.title,
          status: await notifier.translate(`status.${status}`),
        });
      }
    },
  };
}
