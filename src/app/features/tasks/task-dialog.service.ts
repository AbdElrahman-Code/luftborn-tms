import { Injectable } from '@angular/core';

/**
 * Opens the dialog that creates a task. The "New Task" button of the sidebar calls it.
 *
 * Stub: nothing opens yet, because the dialog and its form belong to the tasks feature and do not
 * exist. The button is wired to this method already, so the dialog only has to be filled in here.
 */
@Injectable({ providedIn: 'root' })
export class TaskDialogService {
  /**
   * Opens the create dialog.
   *
   * TODO(tasks): open the task form in a MatDialog. The same method will take the task to edit
   * once the board's cards have an edit action.
   */
  open(): void {
    // Intentionally empty until the task form exists.
  }
}
