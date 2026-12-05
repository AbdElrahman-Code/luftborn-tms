import { inject, Injectable } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';

import { ConfirmDialogService } from '../../shared/ui/confirm-dialog/confirm-dialog.service';
import { Task, TaskDraft } from './domain/task';
import { errorMessageKey } from './state/task-errors';
import { TaskNotifier } from './state/task-notifier';
import { TaskStore } from './state/task.store';
import type {
  TaskFormDialog,
  TaskFormDialogData,
  TaskSaveResult,
} from './ui/task-form-dialog/task-form-dialog';

/**
 * The dialogs of the tasks feature: the form that creates or edits a task, and the question asked
 * before one is deleted. Anything that starts one of them (the sidebar's "New Task" button, a
 * card's menu, an empty column's "+ Add task") calls this and gets the outcome back.
 *
 * It connects the dialogs to the store and says what happened in a snackbar, so the dialogs
 * themselves stay free of both. The form dialog is loaded the first time it is needed: it brings
 * the date picker and the chip input with it, which most visits never use.
 */
@Injectable({ providedIn: 'root' })
export class TaskDialogService {
  private readonly dialog = inject(MatDialog);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly store = inject(TaskStore);
  private readonly notifier = inject(TaskNotifier);

  /** A pressed "New Task" button double-clicked must not open two forms. */
  private formOpen = false;

  /**
   * What the sidebar's "New Task" button calls. The same as {@link openCreate} with no defaults;
   * it keeps the name the button was first wired to.
   */
  open(): void {
    void this.openCreate();
  }

  /**
   * Opens the form for a new task.
   *
   * @param defaults Starting values, such as the status of the column "+ Add task" was pressed in.
   * @returns The task that was created, or `undefined` if the form was cancelled (or one is open).
   */
  openCreate(defaults: Partial<TaskDraft> = {}): Promise<Task | undefined> {
    return this.openForm(
      'create',
      defaults,
      (draft) => this.store.create(draft),
      'snackbar.created',
    );
  }

  /**
   * Opens the form for an existing task.
   *
   * @returns The task as saved, or `undefined` if the form was cancelled (or one is open).
   */
  openEdit(task: Task): Promise<Task | undefined> {
    return this.openForm(
      'edit',
      task,
      (draft) => this.store.update(task.id, draft),
      'snackbar.updated',
    );
  }

  /**
   * Asks whether to delete the task and, if the answer is yes, deletes it. Focus starts on
   * Cancel, so Enter pressed by reflex keeps the task.
   *
   * @returns Whether the task was deleted.
   */
  async confirmDelete(task: Task): Promise<boolean> {
    const [title, message, confirmLabel, cancelLabel] = await Promise.all([
      this.notifier.translate('delete.title'),
      this.notifier.translate('delete.message', { title: task.title }),
      this.notifier.translate('delete.confirm'),
      this.notifier.translate('delete.cancel'),
    ]);
    const confirmed = await this.confirmDialog.confirm({
      title,
      message,
      confirmLabel,
      cancelLabel,
      tone: 'danger',
    });
    if (!confirmed) {
      return false;
    }

    // The store removes the card at once and puts it back, with a message, if the server refuses.
    const removed = await this.store.remove(task.id);
    if (removed) {
      await this.notifier.show('snackbar.deleted', { title: task.title });
    }
    return removed;
  }

  private async openForm(
    mode: TaskFormDialogData['mode'],
    initial: Partial<TaskDraft>,
    run: (draft: TaskDraft) => Promise<Task>,
    successKey: string,
  ): Promise<Task | undefined> {
    if (this.formOpen) {
      return undefined;
    }
    this.formOpen = true;
    try {
      const { TaskFormDialog: dialogComponent } =
        await import('./ui/task-form-dialog/task-form-dialog');
      const ref = this.dialog.open<TaskFormDialog, TaskFormDialogData, Task>(dialogComponent, {
        data: {
          mode,
          initial,
          users: this.store.users(),
          save: (draft) => this.save(run, draft),
        },
        width: '640px',
        maxWidth: 'calc(100vw - 32px)',
      });
      const saved = await firstValueFrom(ref.afterClosed(), { defaultValue: undefined });
      if (saved) {
        await this.notifier.show(successKey, { title: saved.title });
      }
      return saved;
    } finally {
      this.formOpen = false;
    }
  }

  /** Runs the store call and turns a failure into the reason the form shows. */
  private async save(
    run: (draft: TaskDraft) => Promise<Task>,
    draft: TaskDraft,
  ): Promise<TaskSaveResult> {
    try {
      return { saved: true, task: await run(draft) };
    } catch (error) {
      return { saved: false, reason: await this.notifier.translate(errorMessageKey(error)) };
    }
  }
}
