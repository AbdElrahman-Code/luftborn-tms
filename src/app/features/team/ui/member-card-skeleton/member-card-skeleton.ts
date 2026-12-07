import { ChangeDetectionStrategy, Component } from '@angular/core';

import { Skeleton } from '@shared/ui/skeleton/skeleton';

/**
 * A member card of grey blocks: the name, the four counts, the progress and the foot with its
 * avatar. It stands in while the team loads and takes the room a card does, so nothing moves when
 * the cards arrive. It carries no meaning, so it is hidden from assistive technology: the owner
 * marks its container `aria-busy`.
 */
@Component({
  selector: 'app-member-card-skeleton',
  imports: [Skeleton],
  templateUrl: './member-card-skeleton.html',
  styleUrl: './member-card-skeleton.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
})
export class MemberCardSkeleton {
  /** Labels of different lengths, as those of To Do, In Progress, Done and Overdue are. */
  protected readonly countWidths = [
    'calc(var(--tms-space-16) * 3)',
    'calc(var(--tms-space-16) * 5)',
    'calc(var(--tms-space-16) * 3)',
    'calc(var(--tms-space-16) * 4)',
  ];
}
