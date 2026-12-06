import { ChangeDetectionStrategy, Component, computed, linkedSignal, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatPaginatorIntl, MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { provideTranslocoScope, TranslocoPipe } from '@jsverse/transloco';

import { EmptyState } from '@shared/ui/empty-state/empty-state';
import { EMOJI } from '@shared/ui/icon/emoji';
import { injectActiveLang } from '@shared/utils/active-lang';
import { injectIsPhone } from '@shared/utils/is-phone';
import { clampPageIndex, pageOf } from '../../domain/paging';
import { sortTasks, TaskSort } from '../../domain/task-sort';
import { TaskFilterBar } from '../../ui/task-filter-bar/task-filter-bar';
import { TaskLoadError } from '../../ui/task-load-error/task-load-error';
import { TaskNoMatches } from '../../ui/task-no-matches/task-no-matches';
import { TaskTable } from '../../ui/task-table/task-table';
import { TaskTableSkeleton } from '../../ui/task-table-skeleton/task-table-skeleton';
import { injectTaskView } from '../task-view';
import { TaskPaginatorIntl } from './task-paginator-intl';

/** How many tasks a page can hold; the first is the one it starts with. */
export const PAGE_SIZES: readonly number[] = [10, 25, 50];

/**
 * Every task as a sortable, paged table, under the same filter bar as the board (route `/tasks`).
 *
 * The store decides which tasks match the filters and the search; this page orders them by the
 * column the user picked and shows one page of them. It goes back to the first page whenever the
 * filters or the order change, and steps back when the page it is on has emptied (the last task
 * of the last page was deleted). A slow first load shows a skeleton of the table, a failed one an
 * alert with "Try again", and nothing to show says why: no tasks yet, or none that match.
 */
@Component({
  selector: 'app-task-list-page',
  imports: [
    EmptyState,
    MatButtonModule,
    MatPaginatorModule,
    TaskFilterBar,
    TaskLoadError,
    TaskNoMatches,
    TaskTable,
    TaskTableSkeleton,
    TranslocoPipe,
  ],
  providers: [
    provideTranslocoScope('tasks'),
    { provide: MatPaginatorIntl, useClass: TaskPaginatorIntl },
  ],
  templateUrl: './task-list-page.html',
  styleUrl: './task-list-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskListPage {
  protected readonly view = injectTaskView();
  protected readonly store = this.view.store;
  protected readonly emoji = EMOJI;
  private readonly lang = injectActiveLang();

  /** The page-size menu is dropped on a phone, where the paginator has no room for it. */
  protected readonly phone = injectIsPhone();

  protected readonly pageSizes = PAGE_SIZES;
  protected readonly pageSize = signal(PAGE_SIZES[0]);

  /** The column and direction the user picked; `null` keeps the order the API gave. */
  protected readonly sort = signal<TaskSort | null>(null);

  /** The page the user asked for. A new filter or sort starts again from the first. */
  private readonly requestedPage = linkedSignal({
    source: () => ({ filters: this.store.filters(), sort: this.sort() }),
    computation: () => 0,
  });

  private readonly sorted = computed(() =>
    sortTasks(this.store.filteredTasks(), this.sort(), this.lang()),
  );

  /** How many tasks match, over all pages. */
  protected readonly total = computed(() => this.sorted().length);

  /** The page being shown: the requested one, or the last that exists. */
  protected readonly pageIndex = computed(() =>
    clampPageIndex(this.requestedPage(), this.total(), this.pageSize()),
  );

  /** The tasks of the page being shown. */
  protected readonly rows = computed(() =>
    pageOf(this.sorted(), this.pageIndex(), this.pageSize()),
  );

  protected onPage(event: PageEvent): void {
    this.pageSize.set(event.pageSize);
    this.requestedPage.set(event.pageIndex);
  }
}
