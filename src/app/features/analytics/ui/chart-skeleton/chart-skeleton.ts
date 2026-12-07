import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { Skeleton } from '@shared/ui/skeleton/skeleton';

/** What a chart looks like, so its placeholder can take the same room. */
export type ChartSkeletonShape = 'donut' | 'rows' | 'columns';

/**
 * Grey blocks in the shape of a chart that is not there yet: a ring and its legend, a few bars, or
 * a week of columns. It stands in while the tasks load and while a chart waits to scroll into view,
 * and takes about the room the chart will, so nothing moves when the chart arrives. It carries no
 * meaning, so it is hidden from assistive technology: the owner marks its container `aria-busy`.
 */
@Component({
  selector: 'app-chart-skeleton',
  imports: [Skeleton],
  templateUrl: './chart-skeleton.html',
  styleUrl: './chart-skeleton.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
})
export class ChartSkeleton {
  readonly shape = input.required<ChartSkeletonShape>();

  /** Three legend lines, as many as the statuses. */
  protected readonly legend = [0, 1, 2];

  /** Bars of different lengths, so the block reads as a chart and not as a form field. */
  protected readonly rowWidths = ['100%', '64%', '32%'];

  /** A week of columns, one per day, of different heights. */
  protected readonly columnHeights = ['35%', '60%', '45%', '100%', '20%', '75%', '55%'];
}
