import { LiveAnnouncer } from '@angular/cdk/a11y';
import { CdkDropListGroup } from '@angular/cdk/drag-drop';
import { CdkScrollable } from '@angular/cdk/scrolling';
import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { provideTranslocoScope, TranslocoPipe, TranslocoService } from '@jsverse/transloco';

import { Task, TASK_STATUSES, TaskStatus } from '../../domain/task';
import { TasksByStatus } from '../../domain/task-order';
import { TaskColumn, TaskDrop, TaskMoveRequest } from '../task-column/task-column';

const NO_IDS: ReadonlySet<string> = new Set();

/** Where a card was dropped: the task, the column, and the position among that column's cards. */
export interface TaskPlacement {
  readonly taskId: string;
  readonly status: TaskStatus;
  /** The CDK's `currentIndex`: the final position among the cards shown in the column. */
  readonly index: number;
}

/**
 * The three columns side by side, with drag and drop between them (and inside each).
 *
 * `cdkDropListGroup` connects the columns' drop lists, so a card can be dropped on any of them.
 * Layout follows docs/DESIGN.md section 8.7: three columns from 960px, a row that scrolls sideways
 * and snaps on tablets, and on phones a single column (the one named by `mobileColumn`) or, when
 * that is `null`, the columns stacked.
 *
 * Dropping is reported as a {@link TaskPlacement}; the owner moves the card. The board announces
 * the move to screen readers itself. Dragging has no keyboard form, so each card's menu offers
 * "Move to" as the alternative.
 */
@Component({
  selector: 'app-task-board',
  imports: [CdkDropListGroup, CdkScrollable, TaskColumn, TranslocoPipe],
  providers: [provideTranslocoScope('tasks')],
  templateUrl: './task-board.html',
  styleUrl: './task-board.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskBoard {
  private readonly announcer = inject(LiveAnnouncer);
  private readonly transloco = inject(TranslocoService);

  /** The cards of each column, already filtered and in display order. */
  readonly tasksByStatus = input.required<TasksByStatus>();

  readonly overdueIds = input<ReadonlySet<string>>(NO_IDS);

  /** On phones, the one column to show; `null` stacks all three. */
  readonly mobileColumn = input<TaskStatus | null>(null);

  /** A card was dropped on a column. */
  readonly placed = output<TaskPlacement>();

  readonly edit = output<Task>();
  readonly move = output<TaskMoveRequest>();
  readonly remove = output<Task>();

  /** "+ Add task" was pressed in an empty column; carries that column's status. */
  readonly add = output<TaskStatus>();

  protected readonly statuses = TASK_STATUSES;

  protected isHiddenOnPhone(status: TaskStatus): boolean {
    const shown = this.mobileColumn();
    return shown !== null && shown !== status;
  }

  protected onDrop(event: TaskDrop): void {
    const task = event.item.data;
    const status = event.container.data;
    const sameColumn = event.previousContainer === event.container;
    if (sameColumn && event.previousIndex === event.currentIndex) {
      return;
    }

    this.placed.emit({ taskId: task.id, status, index: event.currentIndex });
    this.announce(task, status, sameColumn ? event.currentIndex + 1 : undefined);
  }

  /** Says what happened to a screen reader: the CDK's drag has no spoken feedback of its own. */
  private announce(task: Task, status: TaskStatus, position: number | undefined): void {
    const statusName = this.transloco.translate(`tasks.status.${status}`);
    const message =
      position === undefined
        ? this.transloco.translate('tasks.board.moved', { title: task.title, status: statusName })
        : this.transloco.translate('tasks.board.reordered', {
            title: task.title,
            position,
            status: statusName,
          });
    this.announcer.announce(message, 'polite');
  }
}
