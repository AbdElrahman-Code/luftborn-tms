import { ChangeDetectionStrategy, Component } from '@angular/core';

import { Skeleton } from '../../../../shared/ui/skeleton/skeleton';

/**
 * What the list shows while the first load is slow: a header and rows of grey blocks, laid out
 * like the table that replaces them. The owner marks the surrounding container `aria-busy`.
 */
@Component({
  selector: 'app-task-table-skeleton',
  imports: [Skeleton],
  templateUrl: './task-table-skeleton.html',
  styleUrl: './task-table-skeleton.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
})
export class TaskTableSkeleton {
  protected readonly rows = [0, 1, 2, 3, 4, 5, 6, 7];
}
