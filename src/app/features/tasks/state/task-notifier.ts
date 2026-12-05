import { inject, Injectable } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { TranslocoService } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';

import { errorMessageKey } from './task-errors';

/** Values interpolated into a translated message, e.g. `{ title }` for `{{title}}`. */
export type MessageParams = Readonly<Record<string, number | string>>;

/** Transloco scope that holds every string of the tasks feature. */
export const TASKS_SCOPE = 'tasks';

/** How long a snackbar stays on screen. */
export const SNACKBAR_DURATION_MS = 4000;

/**
 * Shows the feature's snackbars, so the store and the dialog service word and time them the same.
 *
 * Keys are relative to the `tasks` scope (`snackbar.created`, not `tasks.snackbar.created`).
 * Messages are announced politely to screen readers and dismiss themselves after four seconds.
 */
@Injectable({ providedIn: 'root' })
export class TaskNotifier {
  private readonly snackBar = inject(MatSnackBar);
  private readonly transloco = inject(TranslocoService);

  /**
   * Translates a key of the `tasks` scope, loading the scope first when nothing on screen has
   * done so yet, which `TranslocoService.translate` alone would not. If the translations cannot
   * be loaded the key itself is returned: a snackbar with a raw key beats an unhandled rejection.
   */
  translate(key: string, params?: MessageParams): Promise<string> {
    return firstValueFrom(this.transloco.selectTranslate<string>(key, params, TASKS_SCOPE)).catch(
      () => key,
    );
  }

  /** Shows `key` with a Dismiss action. */
  async show(key: string, params?: MessageParams): Promise<void> {
    const [message, dismiss] = await Promise.all([
      this.translate(key, params),
      this.translate('snackbar.dismiss'),
    ]);
    this.snackBar.open(message, dismiss, {
      duration: SNACKBAR_DURATION_MS,
      politeness: 'polite',
    });
  }

  /** Shows `key`, with the human-readable cause of `error` available to it as `{{reason}}`. */
  async showError(key: string, params: MessageParams, error: unknown): Promise<void> {
    const reason = await this.translate(errorMessageKey(error));
    await this.show(key, { ...params, reason });
  }
}
