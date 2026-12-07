import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { provideTranslocoScope, TranslocoPipe } from '@jsverse/transloco';

import { Avatar } from '@shared/ui/avatar/avatar';
import { Icon } from '@shared/ui/icon/icon';
import type { EmojiIconName } from '@shared/ui/icon/icons';
import { injectActiveLang } from '@shared/utils/active-lang';
import type { TeamMember } from '../../domain/team-members';

/** Which count a row shows. The first three are the board's columns, in their order. */
type CountKind = 'todo' | 'in_progress' | 'done' | 'overdue';

/** The field of the member a row counts, which is also the last part of the key of its label. */
type CountField = 'todo' | 'inProgress' | 'done' | 'overdue';

/** One count of the member, ready to show. */
interface Count {
  readonly kind: CountKind;
  readonly icon: EmojiIconName;
  /** Translation key of the label, scope included. */
  readonly key: string;
  readonly count: number;
  /** The number, written in the digits of the language on screen. */
  readonly text: string;
}

/**
 * The four counts, drawn like the header of the four stat cards: the glyph of the card, then the
 * number and the label. In Progress, Done and Overdue are the cards of the same names, and To Do
 * has no card of its own, so it takes the glyph of Total Tasks, like the Open tasks card of the
 * page.
 */
const COUNTS: readonly { kind: CountKind; field: CountField; icon: EmojiIconName }[] = [
  { kind: 'todo', field: 'todo', icon: 'dashboard' },
  { kind: 'in_progress', field: 'inProgress', icon: 'inProgress' },
  { kind: 'done', field: 'done', icon: 'done' },
  { kind: 'overdue', field: 'overdue', icon: 'warning' },
];

/**
 * A person of the team, drawn like a task card: the name for a title, the counts of their tasks as
 * the glyph, the number and the label of a stat card's header, a thin progress bar of how much is
 * done, and under a divider the avatar with the name after an @, as at the foot of a task card.
 *
 * The whole card is the button that shows the person's tasks: the name is the button, and its hit
 * area is stretched over the card, so the card still reads as one article with a heading. Like a
 * task card, it takes a blue border and a tinted shadow when the pointer is on it.
 */
@Component({
  selector: 'app-member-card',
  imports: [Avatar, Icon, TranslocoPipe],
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

  protected readonly counts = computed<readonly Count[]>(() => {
    const member = this.member();
    const numbers = this.numbers();
    return COUNTS.map(({ kind, field, icon }) => ({
      kind,
      icon,
      key: `team.card.counts.${field}`,
      count: member[field],
      text: numbers.format(member[field]),
    }));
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
