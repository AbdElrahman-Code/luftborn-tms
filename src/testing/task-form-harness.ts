import { MatChipGridHarness } from '@angular/material/chips/testing';
import { MatDatepickerInputHarness } from '@angular/material/datepicker/testing';
import { MatDialogHarness } from '@angular/material/dialog/testing';
import { MatFormFieldHarness } from '@angular/material/form-field/testing';
import { MatInputHarness } from '@angular/material/input/testing';
import { MatSelectHarness } from '@angular/material/select/testing';

/** The form field of the task form that is labelled `label` (what the label starts with). */
export function formField(dialog: MatDialogHarness, label: string): Promise<MatFormFieldHarness> {
  return dialog.getHarness(
    MatFormFieldHarness.with({ floatingLabelText: new RegExp(`^${label}`) }),
  );
}

export async function textField(dialog: MatDialogHarness, label: string): Promise<MatInputHarness> {
  return (await formField(dialog, label)).getControl(MatInputHarness) as Promise<MatInputHarness>;
}

export async function selectField(
  dialog: MatDialogHarness,
  label: string,
): Promise<MatSelectHarness> {
  return (await formField(dialog, label)).getControl(MatSelectHarness) as Promise<MatSelectHarness>;
}

export async function dateField(
  dialog: MatDialogHarness,
  label: string,
): Promise<MatDatepickerInputHarness> {
  return (await formField(dialog, label)).getControl(
    MatDatepickerInputHarness,
  ) as Promise<MatDatepickerInputHarness>;
}

export async function tagsField(dialog: MatDialogHarness): Promise<MatChipGridHarness> {
  return (await formField(dialog, 'Tags')).getControl(
    MatChipGridHarness,
  ) as Promise<MatChipGridHarness>;
}

/** What {@link fillTaskForm} types in. Anything left out stays as the form has it. */
export interface TaskFormValues {
  readonly title?: string;
  readonly description?: string;
  readonly priority?: string;
  readonly status?: string;
  /** As typed into the date field, e.g. `12/10/2026`. */
  readonly dueDate?: string;
  /** The name of a person in the assignee list, e.g. `Sarah Smith`. */
  readonly assignee?: string;
}

/** Fills the task form the way a person would, field by field. */
export async function fillTaskForm(
  dialog: MatDialogHarness,
  values: TaskFormValues,
): Promise<void> {
  if (values.title !== undefined) {
    await (await textField(dialog, 'Title')).setValue(values.title);
  }
  if (values.description !== undefined) {
    await (await textField(dialog, 'Description')).setValue(values.description);
  }
  if (values.priority !== undefined) {
    await (await selectField(dialog, 'Priority')).clickOptions({ text: values.priority });
  }
  if (values.status !== undefined) {
    await (await selectField(dialog, 'Status')).clickOptions({ text: values.status });
  }
  if (values.dueDate !== undefined) {
    await (await dateField(dialog, 'Due date')).setValue(values.dueDate);
  }
  if (values.assignee !== undefined) {
    await (await selectField(dialog, 'Assignee')).clickOptions({ text: values.assignee });
  }
}
