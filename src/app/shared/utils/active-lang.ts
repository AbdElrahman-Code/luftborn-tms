import { inject, Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { TranslocoService } from '@jsverse/transloco';

/**
 * The active Transloco language as a signal, e.g. to pick a plural category or format a date for
 * the language on screen. It updates when the user switches language.
 *
 * Call it in an injection context, such as a field initialiser.
 */
export function injectActiveLang(): Signal<string> {
  const transloco = inject(TranslocoService);
  return toSignal(transloco.langChanges$, { initialValue: transloco.getActiveLang() });
}
