import { COMMA, ENTER } from '@angular/cdk/keycodes';
import { BreakpointObserver } from '@angular/cdk/layout';
import { TextFieldModule } from '@angular/cdk/text-field';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatChipInputEvent, MatChipsModule } from '@angular/material/chips';
import { MAT_DATE_LOCALE, provideNativeDateAdapter } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { provideTranslocoScope, TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { filter, map } from 'rxjs';

import { confirmAction } from '../../../../shared/ui/confirm-dialog/confirm-dialog';
import { ErrorBanner } from '../../../../shared/ui/error-banner/error-banner';
import { injectActiveLang } from '../../../../shared/utils/active-lang';
import { NOW } from '../../../../shared/utils/clock';
import { Assignee, Task, TASK_PRIORITIES, TASK_STATUSES, TaskDraft } from '../../domain/task';
import {
  createTaskForm,
  DESCRIPTION_MAX_LENGTH,
  MAX_TAGS,
  TAG_MAX_LENGTH,
  TaskFormMode,
  toTaskDraft,
} from '../../forms/task-form';
import { FieldError, firstFieldError } from '../../forms/task-form-errors';

/** What saving came to. A failure carries its reason, already worded for the user. */
export type TaskSaveResult =
  | { readonly saved: true; readonly task: Task }
  | { readonly saved: false; readonly reason: string };

/** What the dialog is opened with. */
export interface TaskFormDialogData {
  readonly mode: TaskFormMode;

  /** The task being edited, or the starting values of a new one (a column presets its status). */
  readonly initial?: Partial<TaskDraft>;

  /** Everyone the task can be assigned to. */
  readonly users: readonly Assignee[];

  /**
   * Saves the draft. The dialog neither knows where it goes nor how a failure reads: it shows the
   * `reason` of a failed save, keeps the form as it is for another try, and closes on success.
   */
  readonly save: (draft: TaskDraft) => Promise<TaskSaveResult>;
}

type Field = 'title' | 'description' | 'priority' | 'status' | 'dueDate' | 'assigneeId';

/** The fields in reading order, which is the order a failed save looks for one to focus. */
const FIELDS: readonly Field[] = [
  'title',
  'description',
  'priority',
  'status',
  'dueDate',
  'assigneeId',
];

/**
 * The form that creates or edits a task, in a dialog.
 *
 * The fields show their message once the user has left them, or on the first attempt to save,
 * and a failed attempt moves focus to the first field that needs attention. Saving shows
 * "Saving…" and cannot be repeated; a failure keeps the dialog open with the values intact and a
 * "Try again" button. Closing a dialog with unsaved edits (Cancel, Escape, a click outside) asks
 * before throwing them away.
 *
 * It closes with the saved task, or with nothing when it was cancelled. Open it with
 * `TaskDialogService`, which supplies `save`.
 */
@Component({
  selector: 'app-task-form-dialog',
  imports: [
    ErrorBanner,
    MatButtonModule,
    MatChipsModule,
    MatDatepickerModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    ReactiveFormsModule,
    TextFieldModule,
    TranslocoPipe,
  ],
  providers: [
    provideTranslocoScope('tasks'),
    provideNativeDateAdapter(),
    // The calendar writes month and day names in the language the user chose.
    { provide: MAT_DATE_LOCALE, useFactory: () => inject(TranslocoService).getActiveLang() },
  ],
  templateUrl: './task-form-dialog.html',
  styleUrl: './task-form-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskFormDialog {
  private readonly ref = inject<MatDialogRef<TaskFormDialog, Task>>(MatDialogRef);
  private readonly dialog = inject(MatDialog);
  private readonly transloco = inject(TranslocoService);
  private readonly root = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly lang = injectActiveLang();

  protected readonly data = inject<TaskFormDialogData>(MAT_DIALOG_DATA);

  protected readonly form = createTaskForm(this.fb, this.data.mode, this.data.initial, inject(NOW));

  protected readonly statuses = TASK_STATUSES;
  protected readonly priorities = TASK_PRIORITIES;
  protected readonly maxTags = MAX_TAGS;
  protected readonly tagMaxLength = TAG_MAX_LENGTH;
  protected readonly separatorKeys = [ENTER, COMMA] as const;

  protected readonly saving = signal(false);

  /** Why the last attempt to save failed; cleared when the next one starts. */
  protected readonly failure = signal<string | undefined>(undefined);

  /** On a phone the calendar opens as a dialog of its own: a popup would not fit. */
  protected readonly phone = toSignal(
    inject(BreakpointObserver)
      .observe('(max-width: 599.98px)')
      .pipe(map((state) => state.matches)),
    { initialValue: false },
  );

  /** The characters in the description right now, as the digits of the active language. */
  private readonly descriptionLength = toSignal(
    this.form.controls.description.valueChanges.pipe(map((value) => value.length)),
    { initialValue: this.form.controls.description.value.length },
  );
  protected readonly descriptionCount = computed(() =>
    new Intl.NumberFormat(this.lang()).format(this.descriptionLength()),
  );
  protected readonly descriptionMax = computed(() =>
    new Intl.NumberFormat(this.lang()).format(DESCRIPTION_MAX_LENGTH),
  );

  /** The people to pick from; whoever the task is already assigned to stays pickable. */
  protected readonly assignees = computed<readonly Assignee[]>(() => {
    const current = this.data.initial?.assignee;
    return current && !this.data.users.some((user) => user.id === current.id)
      ? [current, ...this.data.users]
      : this.data.users;
  });

  /** Reading it in the template re-renders the messages whenever validity changes. */
  private readonly status = toSignal(this.form.statusChanges, {
    initialValue: this.form.status,
  });

  private confirmingDiscard = false;

  constructor() {
    // Closing is decided here, because losing a half-written task needs a second thought.
    this.ref.disableClose = true;
    this.ref
      .backdropClick()
      .pipe(takeUntilDestroyed())
      .subscribe(() => void this.cancel());
    this.ref
      .keydownEvents()
      .pipe(
        filter((event) => event.key === 'Escape'),
        takeUntilDestroyed(),
      )
      .subscribe((event) => {
        event.preventDefault();
        void this.cancel();
      });
  }

  /** The message to show under a field, if its control has an error. */
  protected error(field: Field): FieldError | undefined {
    this.status();
    return firstFieldError(this.form.controls[field].errors);
  }

  /**
   * The message under the tags. A chip grid takes its error state from a form control of its own
   * and the tags are an array, so the message is shown by hand, once a tag was added or a save
   * was tried.
   */
  protected tagsError(): FieldError | undefined {
    this.status();
    const tags = this.form.controls.tags;
    return tags.touched ? firstFieldError(tags.errors) : undefined;
  }

  protected addTag(event: MatChipInputEvent): void {
    const tag = event.value.trim();
    if (tag !== '') {
      this.form.controls.tags.push(this.fb.control(tag));
      this.form.controls.tags.markAsDirty();
    }
    this.form.controls.tags.markAsTouched();
    event.chipInput.clear();
  }

  protected removeTag(index: number): void {
    this.form.controls.tags.removeAt(index);
    this.form.controls.tags.markAsDirty();
  }

  protected async submit(): Promise<void> {
    if (this.saving()) {
      return;
    }
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      this.focusFirstInvalid();
      return;
    }

    this.failure.set(undefined);
    this.saving.set(true);
    try {
      const result = await this.data.save(
        toTaskDraft(this.form, this.data.users, this.data.initial),
      );
      if (result.saved) {
        this.ref.close(result.task);
      } else {
        this.failure.set(result.reason);
      }
    } finally {
      this.saving.set(false);
    }
  }

  /** Closes the dialog, after asking when there are edits to lose. */
  protected async cancel(): Promise<void> {
    if (this.saving() || this.confirmingDiscard) {
      return;
    }
    if (this.form.dirty && !(await this.confirmDiscard())) {
      return;
    }
    this.ref.close();
  }

  private async confirmDiscard(): Promise<boolean> {
    this.confirmingDiscard = true;
    try {
      return await confirmAction(this.dialog, {
        title: this.transloco.translate('tasks.form.discard.title'),
        message: this.transloco.translate('tasks.form.discard.message'),
        confirmLabel: this.transloco.translate('tasks.form.discard.confirm'),
        cancelLabel: this.transloco.translate('tasks.form.discard.cancel'),
        tone: 'danger',
      });
    } finally {
      this.confirmingDiscard = false;
    }
  }

  /** Puts the cursor on the first field that needs attention: the first in reading order. */
  private focusFirstInvalid(): void {
    // The model decides, not the `ng-invalid` classes, which lag a change-detection pass behind.
    const field = FIELDS.find((name) => this.form.controls[name].invalid);
    const selector = field ? `[formcontrolname="${field}"]` : '.tags-input';
    this.root.nativeElement.querySelector<HTMLElement>(selector)?.focus();
  }
}
