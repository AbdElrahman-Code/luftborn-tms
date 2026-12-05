import { CdkDrag, CdkDragDrop, CdkDropList } from '@angular/cdk/drag-drop';

import { Task, TaskStatus } from '../app/features/tasks/domain/task';

export interface DropOptions {
  readonly task: Task;
  /** The column the card was picked up from. */
  readonly from: TaskStatus;
  /** The column it was dropped on; the same as `from` for a reorder. */
  readonly to: TaskStatus;
  readonly previousIndex: number;
  readonly currentIndex: number;
}

/** What the CDK would hand over for a drop list: the board only reads its `data`. */
function dropListOf(status: TaskStatus): CdkDropList<TaskStatus> {
  return { data: status } as CdkDropList<TaskStatus>;
}

/**
 * The event the CDK emits when a card is dropped, built by hand.
 *
 * A real drag needs layout (the CDK measures the cards to work out where one lands) and jsdom has
 * none, so tests trigger `cdkDropListDropped` with this and check what the board does with it.
 */
export function dropEvent({
  task,
  from,
  to,
  previousIndex,
  currentIndex,
}: DropOptions): CdkDragDrop<TaskStatus, TaskStatus, Task> {
  const previousContainer = dropListOf(from);
  return {
    previousIndex,
    currentIndex,
    item: { data: task } as CdkDrag<Task>,
    container: from === to ? previousContainer : dropListOf(to),
    previousContainer,
    isPointerOverContainer: true,
    distance: { x: 0, y: 0 },
    dropPoint: { x: 0, y: 0 },
    event: new MouseEvent('mouseup'),
  };
}
