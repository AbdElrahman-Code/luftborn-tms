import {
  FormArray,
  FormControl,
  FormGroup,
  NonNullableFormBuilder,
  Validators,
} from '@angular/forms';

import { formatDateOnly, parseDateOnly } from '../domain/date-only';
import { Assignee, TaskDraft, TaskPriority, TaskStatus } from '../domain/task';
import {
  maxItems,
  notBlank,
  notInPast,
  NotInPastOptions,
  trimmedMinLength,
  uniqueTags,
} from './task-validators';

/** Whether the form creates a task or edits an existing one. */
export type TaskFormMode = 'create' | 'edit';

export const TITLE_MIN_LENGTH = 3;
export const TITLE_MAX_LENGTH = 120;
export const DESCRIPTION_MAX_LENGTH = 1000;
export const MAX_TAGS = 5;
export const TAG_MAX_LENGTH = 30;

/** The controls of the task form, typed end to end. */
export interface TaskFormControls {
  title: FormControl<string>;
  description: FormControl<string>;
  priority: FormControl<TaskPriority>;
  status: FormControl<TaskStatus>;
  /** A `Date` because that is what the datepicker's native adapter reads and writes. */
  dueDate: FormControl<Date | null>;
  assigneeId: FormControl<string>;
  tags: FormArray<FormControl<string>>;
}

export type TaskForm = FormGroup<TaskFormControls>;

/**
 * Builds the form for creating or editing a task.
 *
 * - Title: required, not only spaces, at least three characters once trimmed, at most 120.
 * - Description: optional, at most 1000 characters.
 * - Due date: required. A new task cannot be due in the past; an edited one cannot be moved into
 *   the past, but keeps whatever date it already has, so an overdue task can still be edited.
 * - Assignee: required.
 * - Tags: at most five, none twice.
 *
 * Every control updates as the user types, so the values are current when the form is submitted,
 * Enter in a text field included. (`updateOn: 'blur'` would not be: Angular flushes pending
 * values at submit only for `updateOn: 'submit'`, so a title typed and submitted with Enter would
 * still read as empty.) When a message appears is up to the template: Material shows a field's
 * message once the field was left, or a save was attempted, not on every keystroke.
 *
 * @param initial The task being edited, or defaults for a new one (a column's "Add task" presets
 *   its status, for example). Anything missing gets a sensible default.
 * @param today The reference "now" of the due-date rule; injectable for tests.
 */
export function createTaskForm(
  fb: NonNullableFormBuilder,
  mode: TaskFormMode,
  initial: Partial<TaskDraft> = {},
  today?: NotInPastOptions['today'],
): TaskForm {
  const dueDate = initial.dueDate ? (parseDateOnly(initial.dueDate) ?? null) : null;

  return fb.group<TaskFormControls>({
    title: fb.control(initial.title ?? '', [
      Validators.required,
      notBlank,
      trimmedMinLength(TITLE_MIN_LENGTH),
      Validators.maxLength(TITLE_MAX_LENGTH),
    ]),
    description: fb.control(initial.description ?? '', [
      Validators.maxLength(DESCRIPTION_MAX_LENGTH),
    ]),
    priority: fb.control<TaskPriority>(initial.priority ?? 'medium', Validators.required),
    status: fb.control<TaskStatus>(initial.status ?? 'todo', Validators.required),
    dueDate: fb.control<Date | null>(dueDate, [
      Validators.required,
      notInPast({ today, unchangedFrom: mode === 'edit' ? dueDate : null }),
    ]),
    assigneeId: fb.control(initial.assignee?.id ?? '', Validators.required),
    tags: fb.array(
      (initial.tags ?? []).map((tag) => fb.control(tag)),
      {
        validators: [maxItems(MAX_TAGS), uniqueTags],
      },
    ),
  });
}

/**
 * Turns a valid form into the draft the store saves: text trimmed, the date as `YYYY-MM-DD`, the
 * assignee as the full object. `completedAt` is not part of it; the store derives that from the
 * status.
 *
 * @param users Everyone who can be assigned; the selected id is looked up here.
 * @param initial The task being edited. Its assignee is used if the user list does not (yet)
 *   contain them, so editing never silently drops the assignee.
 * @throws If the form is incomplete (no date, or an assignee nobody knows). Check validity first.
 */
export function toTaskDraft(
  form: TaskForm,
  users: readonly Assignee[],
  initial?: Partial<TaskDraft>,
): TaskDraft {
  const raw = form.getRawValue();
  const assignee =
    users.find((user) => user.id === raw.assigneeId) ??
    (initial?.assignee?.id === raw.assigneeId ? initial.assignee : undefined);
  if (!assignee || !raw.dueDate) {
    throw new Error('toTaskDraft: the form is incomplete');
  }
  return {
    title: raw.title.trim(),
    description: raw.description.trim(),
    status: raw.status,
    priority: raw.priority,
    dueDate: formatDateOnly(raw.dueDate),
    assignee,
    tags: raw.tags.map((tag) => tag.trim()).filter((tag) => tag !== ''),
  };
}
