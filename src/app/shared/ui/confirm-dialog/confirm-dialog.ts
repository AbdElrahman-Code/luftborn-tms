import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule } from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';

/** Everything the dialog says. The caller translates, so the dialog knows no language. */
export interface ConfirmDialogData {
  readonly title: string;
  readonly message: string;
  readonly confirmLabel: string;
  readonly cancelLabel: string;
  /** `danger` paints the confirm button in the error colour. Defaults to `primary`. */
  readonly tone?: 'primary' | 'danger';
}

/**
 * A question with two answers. It closes with `true` for the confirm button and `false` for
 * cancel; focus starts on Cancel, so pressing Enter by reflex never confirms a destructive action.
 * Open it with {@link confirmAction}.
 */
@Component({
  selector: 'app-confirm-dialog',
  imports: [MatDialogModule, MatButtonModule],
  template: `
    <h2 mat-dialog-title>{{ data.title }}</h2>
    <mat-dialog-content>
      <p class="message">{{ data.message }}</p>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" [mat-dialog-close]="false" cdkFocusInitial>
        {{ data.cancelLabel }}
      </button>
      <button
        mat-flat-button
        type="button"
        class="confirm"
        [class.confirm--danger]="data.tone === 'danger'"
        [mat-dialog-close]="true"
      >
        {{ data.confirmLabel }}
      </button>
    </mat-dialog-actions>
  `,
  styles: `
    .message {
      margin: 0;
    }

    .confirm--danger {
      --mat-button-filled-container-color: var(--tms-color-danger, #d32f2f);
      --mat-button-filled-label-text-color: var(--tms-color-surface, #fff);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmDialog {
  protected readonly data = inject<ConfirmDialogData>(MAT_DIALOG_DATA);
}

/**
 * Asks the question and resolves with the answer. Escape, a click outside the dialog and the
 * cancel button all mean no.
 */
export async function confirmAction(dialog: MatDialog, data: ConfirmDialogData): Promise<boolean> {
  const ref = dialog.open<ConfirmDialog, ConfirmDialogData, boolean>(ConfirmDialog, {
    data,
    role: 'alertdialog',
    width: '400px',
    maxWidth: '90vw',
  });
  return (await firstValueFrom(ref.afterClosed(), { defaultValue: false })) === true;
}
