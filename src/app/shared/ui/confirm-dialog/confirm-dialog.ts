import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';

/** The id of the message, which the dialog container points `aria-describedby` at. */
export const CONFIRM_DIALOG_MESSAGE_ID = 'confirm-dialog-message';

export interface ConfirmDialogData {
  readonly title: string;
  readonly message: string;
  readonly confirmLabel: string;
  readonly cancelLabel: string;
  /**
   * `danger` paints the confirm button red, for what cannot be undone. Defaults to `primary`.
   * The red keeps white text above 4.5:1 (DESIGN 8.1).
   */
  readonly tone?: 'primary' | 'danger';
}

/**
 * The body of a yes/no question, shown by {@link ConfirmDialogService}. All the text comes in
 * through the dialog data already translated, so one dialog serves every confirmation in the app.
 *
 * Focus starts on Cancel: Enter or Space pressed right after the dialog opened must not confirm
 * the action by accident.
 */
@Component({
  selector: 'app-confirm-dialog',
  imports: [MatDialogModule],
  template: `
    <h2 mat-dialog-title>{{ data.title }}</h2>
    <mat-dialog-content>
      <p [id]="messageId">{{ data.message }}</p>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button
        type="button"
        class="tms-btn tms-btn--outline"
        [mat-dialog-close]="false"
        cdkFocusInitial
      >
        {{ data.cancelLabel }}
      </button>
      <button
        type="button"
        class="tms-btn"
        [class.tms-btn--primary]="!danger"
        [class.tms-btn--danger]="danger"
        [mat-dialog-close]="true"
      >
        {{ data.confirmLabel }}
      </button>
    </mat-dialog-actions>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmDialog {
  protected readonly data = inject<ConfirmDialogData>(MAT_DIALOG_DATA);
  protected readonly messageId = CONFIRM_DIALOG_MESSAGE_ID;
  protected readonly danger = this.data.tone === 'danger';
}
