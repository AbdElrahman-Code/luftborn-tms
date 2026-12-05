import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { provideTranslocoScope, TranslocoPipe } from '@jsverse/transloco';

import { EmptyState } from '../../../../shared/ui/empty-state/empty-state';
import { ErrorBanner } from '../../../../shared/ui/error-banner/error-banner';
import { TaskStatus } from '../../domain/task';
import { TaskBoard, TaskPlacement } from '../../ui/task-board/task-board';
import { TaskBoardSkeleton } from '../../ui/task-board-skeleton/task-board-skeleton';
import { TaskFilterBar } from '../../ui/task-filter-bar/task-filter-bar';
import { injectTaskView } from '../task-view';

/**
 * The filter bar above the board of tasks: the page the dashboard embeds.
 *
 * It connects the store to the pieces below it. Filters go to the store and come back as inputs;
 * a card dropped on a column is moved, optimistically, and put back with a message if the server
 * refuses; the card's menu and the empty columns start the dialogs. While the first load is slow
 * it shows the skeleton of the board, and when it fails an alert with "Try again".
 */
@Component({
  selector: 'app-board-page',
  imports: [
    EmptyState,
    ErrorBanner,
    MatButtonModule,
    TaskBoard,
    TaskBoardSkeleton,
    TaskFilterBar,
    TranslocoPipe,
  ],
  providers: [provideTranslocoScope('tasks')],
  templateUrl: './board-page.html',
  styleUrl: './board-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BoardPage {
  protected readonly view = injectTaskView();
  protected readonly store = this.view.store;

  /**
   * On a phone the status chips pick the column to show, one at a time (docs/DESIGN.md section
   * 8.7); "All" stacks the three. Wider screens always show all three columns.
   */
  protected readonly mobileColumn = computed<TaskStatus | null>(() => {
    const status = this.store.status();
    return status === 'all' ? null : status;
  });

  protected onPlaced({ taskId, status, index }: TaskPlacement): void {
    void this.store.moveTo(taskId, status, index);
  }
}
