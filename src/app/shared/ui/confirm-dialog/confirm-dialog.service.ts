import { inject, Injectable } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';

import { CONFIRM_DIALOG_MESSAGE_ID, ConfirmDialog, ConfirmDialogData } from './confirm-dialog';

/**
 * Asks the user a yes/no question in a dialog.
 *
 * The dialog is an `alertdialog`, so a screen reader reads the title and the message out when it
 * opens. Material returns focus to the control that opened it when it closes, and closes it by
 * itself when the route changes.
 */
@Injectable({ providedIn: 'root' })
export class ConfirmDialogService {
  private readonly dialog = inject(MatDialog);

  /**
   * Resolves to `true` when the user confirms, and to `false` for everything else: Cancel, Escape
   * and a click outside the dialog all mean "no".
   */
  async confirm(data: ConfirmDialogData): Promise<boolean> {
    const dialogRef = this.dialog.open<ConfirmDialog, ConfirmDialogData, boolean>(ConfirmDialog, {
      data,
      role: 'alertdialog',
      ariaModal: true,
      ariaDescribedBy: CONFIRM_DIALOG_MESSAGE_ID,
      width: '400px',
      maxWidth: 'calc(100vw - 32px)',
    });

    return (await firstValueFrom(dialogRef.afterClosed())) === true;
  }
}
