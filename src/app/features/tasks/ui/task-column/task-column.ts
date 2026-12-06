import { CdkDrag, CdkDragDrop, CdkDropList } from '@angular/cdk/drag-drop';
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { provideTranslocoScope, TranslocoPipe } from '@jsverse/transloco';

import { EmptyState } from '@shared/ui/empty-state/empty-state';
import { Task, TaskStatus } from '../../domain/task';
import { TaskCard } from '../task-card/task-card';

/** A card dropped on a column, as the CDK reports it: the column's status travels as its data. */
export type TaskDrop = CdkDragDrop<TaskStatus, TaskStatus, Task>;

/** A status picked from a card's "Move to" menu. */
export interface TaskMoveRequest {
  readonly task: Task;
  readonly status: TaskStatus;
}

const NO_IDS: ReadonlySet<string> = new Set();

let nextColumnId = 0;

/**
 * The whole card is dragged (Figma draws no handle). A finger has to rest on it first, so that a
 * swipe over the cards still scrolls the page; a mouse drags at once.
 */
const DRAG_START_DELAY = { touch: 250, mouse: 0 };

/**
 * One column of the board: an uppercase title with a count badge, and the cards of one status as
 * a drop list. An empty column says so and offers "+ Add task".
 *
 * It does not move anything: a drop is handed to the owner as it came from the CDK, and the owner
 * decides. While a card is dragged, its slot shows a dashed placeholder and the card under the
 * pointer lifts with a shadow.
 */
@Component({
  selector: 'app-task-column',
  imports: [CdkDrag, CdkDropList, EmptyState, MatButtonModule, TaskCard, TranslocoPipe],
  providers: [provideTranslocoScope('tasks')],
  templateUrl: './task-column.html',
  styleUrl: './task-column.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskColumn {
  readonly status = input.required<TaskStatus>();

  /** The cards to show, in order. */
  readonly tasks = input.required<readonly Task[]>();

  /** Ids of the tasks to flag as overdue. */
  readonly overdueIds = input<ReadonlySet<string>>(NO_IDS);

  /** A card was dropped here, from this column or another. */
  readonly dropped = output<TaskDrop>();

  readonly edit = output<Task>();
  readonly move = output<TaskMoveRequest>();
  readonly remove = output<Task>();

  /** "+ Add task" was pressed in the empty column. */
  readonly add = output<void>();

  protected readonly headingId = `task-column-${nextColumnId++}`;
  protected readonly dragDelay = DRAG_START_DELAY;
}
