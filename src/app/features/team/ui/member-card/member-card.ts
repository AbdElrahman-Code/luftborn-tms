import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { provideTranslocoScope, TranslocoPipe } from '@jsverse/transloco';

import { Avatar } from '@shared/ui/avatar/avatar';
import { injectActiveLang } from '@shared/utils/active-lang';
import type { TeamMember } from '../../domain/team-members';

/** Which count a pill shows. The first three are the board's columns, in their order. */
type PillKind = 'todo' | 'in_progress' | 'done' | 'overdue';

/** One count of the member, ready to show. */
interface Pill {
  readonly kind: PillKind;
  /** Translation key of the message, scope included. It takes the number as `count`. */
  readonly key: string;
  readonly count: number;
  /** The number, written in the digits of the language on screen. */
  readonly text: string;
}

/**
 * A person of the team, drawn like a task card: the name for a title, the counts of their tasks as
 * badges like the priority badges, a thin progress bar of how much is done, and under a divider
 * the avatar with the name after an @, as at the foot of a task card.
 *
 * The whole card is the button that shows the person's tasks: the name is the button, and its hit
 * area is stretched over the card, so the card still reads as one article with a heading. Like a
 * task card, it takes a blue border and a tinted shadow when the pointer is on it.
 */
@Component({
  selector: 'app-member-card',
  imports: [Avatar, TranslocoPipe],
  providers: [provideTranslocoScope('team')],
  templateUrl: './member-card.html',
  styleUrl: './member-card.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MemberCard {
  readonly member = input.required<TeamMember>();

  /** The user asked for the tasks of this person. */
  readonly show = output<void>();

  private readonly lang = injectActiveLang();
  private readonly numbers = computed(() => new Intl.NumberFormat(this.lang()));
  private readonly percents = computed(
    () => new Intl.NumberFormat(this.lang(), { style: 'percent', maximumFractionDigits: 0 }),
  );

  protected readonly pills = computed<readonly Pill[]>(() => {
    const member = this.member();
    const numbers = this.numbers();
    const pill = (kind: PillKind, key: string, count: number): Pill => ({
      kind,
      key: `team.card.counts.${key}`,
      count,
      text: numbers.format(count),
    });
    return [
      pill('todo', 'todo', member.todo),
      pill('in_progress', 'inProgress', member.inProgress),
      pill('done', 'done', member.done),
      pill('overdue', 'overdue', member.overdue),
    ];
  });

  /** The values of the progress messages, in the digits of the language on screen. */
  protected readonly progress = computed(() => {
    const member = this.member();
    return {
      done: this.numbers().format(member.done),
      total: this.numbers().format(member.total),
      percent: this.percents().format(member.progress),
    };
  });

  /** How much of the bar is full, as a percentage of its width. */
  protected readonly fill = computed(() => this.member().progress * 100);
}
