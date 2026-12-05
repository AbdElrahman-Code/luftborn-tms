import { inject, Injectable } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatPaginatorIntl } from '@angular/material/paginator';
import { TranslocoService } from '@jsverse/transloco';

import { TASKS_SCOPE } from '../../state/task-notifier';

/**
 * The words of the paginator ("Tasks per page", "1-10 of 25", the button labels) from the `tasks`
 * translations, in the language on screen and following it when the user switches. Numbers are
 * written the way that language writes them.
 *
 * Provide it where the paginator is: `{ provide: MatPaginatorIntl, useClass: TaskPaginatorIntl }`.
 */
@Injectable()
export class TaskPaginatorIntl extends MatPaginatorIntl {
  private readonly transloco = inject(TranslocoService);

  constructor() {
    super();
    // Emits when the scope of the active language has loaded, and again on each language switch,
    // which is when `translate()` can be trusted to find the words.
    this.transloco
      .selectTranslate('list.paginator.itemsPerPage', {}, TASKS_SCOPE)
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.translateLabels());
  }

  private translateLabels(): void {
    const text = (key: string, params?: Record<string, string>): string =>
      this.transloco.translate(`${TASKS_SCOPE}.list.paginator.${key}`, params);
    const digits = new Intl.NumberFormat(this.transloco.getActiveLang());

    this.itemsPerPageLabel = text('itemsPerPage');
    this.nextPageLabel = text('nextPage');
    this.previousPageLabel = text('previousPage');
    this.firstPageLabel = text('firstPage');
    this.lastPageLabel = text('lastPage');
    this.getRangeLabel = (page, pageSize, length) => {
      if (length === 0 || pageSize === 0) {
        return text('rangeEmpty', { total: digits.format(length) });
      }
      const start = page * pageSize;
      return text('range', {
        start: digits.format(start + 1),
        end: digits.format(Math.min(start + pageSize, length)),
        total: digits.format(length),
      });
    };
    // Tells a paginator that is already on screen to read the new words.
    this.changes.next();
  }
}
