import { ChangeDetectionStrategy, Component } from '@angular/core';

import { Skeleton } from '../../../../shared/ui/skeleton/skeleton';

/**
 * What the board shows while the first load is slow: the same three columns, each with a header
 * and three cards made of grey blocks. The owner marks the surrounding container `aria-busy`.
 */
@Component({
  selector: 'app-task-board-skeleton',
  imports: [Skeleton],
  templateUrl: './task-board-skeleton.html',
  styleUrl: './task-board-skeleton.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
})
export class TaskBoardSkeleton {
  protected readonly columns = [0, 1, 2];
  protected readonly cards = [0, 1, 2];
}
