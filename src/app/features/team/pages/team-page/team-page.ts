import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { Router } from '@angular/router';
import { provideTranslocoScope, TranslocoPipe } from '@jsverse/transloco';

import { AppError } from '@core/http/app-error';
import { SearchStore } from '@core/state/search.store';
import { StatCard } from '@shared/ui/stat-card/stat-card';
import type { StatKind, StatTone } from '@shared/ui/stat-card/stat-card';
import { TaskStore } from '@features/tasks';
import { EmptyState } from '@shared/ui/empty-state/empty-state';
import { ErrorBanner } from '@shared/ui/error-banner/error-banner';
import type { EmojiIconName } from '@shared/ui/icon/icons';
import { Panel } from '@shared/ui/panel/panel';
import { injectActiveLang } from '@shared/utils/active-lang';
import { pluralKey } from '@shared/kernel/plural-key';
import { filterMembers } from '../../domain/filter-members';
import { teamMembers } from '../../domain/team-members';
import type { TeamMember } from '../../domain/team-members';
import { teamSummary } from '../../domain/team-summary';
import { MemberCard } from '../../ui/member-card/member-card';
import { MemberCardSkeleton } from '../../ui/member-card-skeleton/member-card-skeleton';

/** Cards of grey that stand in while the team loads: two rows of the three-column grid. */
const SKELETON_CARDS: readonly number[] = [0, 1, 2, 3, 4, 5];

/** What one card of the stat row says, before translation. */
interface SummaryCard {
  readonly kind: StatKind;
  readonly icon: EmojiIconName;
  /** Translation key of the label, scope included. */
  readonly labelKey: string;
  /** The number, written in the digits of the language on screen. */
  readonly value: string;
  /** Translation key and values of the line under the number. */
  readonly changeKey: string;
  readonly changeParams: Readonly<Record<string, string>>;
  readonly tone: StatTone;
}

/**
 * The team (route `/team`): the dashboard's row of stat cards, then a card for each person with
 * the tasks they have, in a panel like a column of the board, the person with the most open tasks
 * first.
 *
 * The people are the users of the task store, and what they have is counted from every task the
 * store holds, so the filters of the board and the list do not change the numbers, and neither
 * does the search: the stat row is the whole team. The search box of the header narrows the cards
 * by name, through the same {@link SearchStore} that narrows the tasks. Choosing a person goes to
 * `/tasks` with that person as the only filter. The numbers come from the pure functions of
 * `domain/`; this page only chooses words and layout. While the tasks or the people load, grey
 * cards stand where the cards will be; a failed load is an alert with "Try again"; no people say
 * so instead of showing an empty panel, and no one who matches the search says so in place of the
 * panel, under the stat row.
 */
@Component({
  selector: 'app-team-page',
  imports: [
    EmptyState,
    ErrorBanner,
    MatButtonModule,
    MemberCard,
    MemberCardSkeleton,
    Panel,
    StatCard,
    TranslocoPipe,
  ],
  providers: [provideTranslocoScope('team')],
  templateUrl: './team-page.html',
  styleUrl: './team-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TeamPage {
  protected readonly store = inject(TaskStore);
  protected readonly search = inject(SearchStore);
  private readonly router = inject(Router);
  private readonly lang = injectActiveLang();

  private readonly numbers = computed(() => new Intl.NumberFormat(this.lang()));
  private readonly percents = computed(
    () => new Intl.NumberFormat(this.lang(), { style: 'percent', maximumFractionDigits: 0 }),
  );

  private readonly members = computed(() =>
    teamMembers(this.store.users(), this.store.tasks(), this.store.overdueIds()),
  );

  /** The whole team added up, not only the people the search leaves. */
  private readonly totals = computed(() => teamSummary(this.members()));

  /**
   * The four cards of the stat row. Each reuses the icon and the sizes of the dashboard card that
   * means the same: `dashboard` for the tasks, `done` and `warning` as they are. The team has no
   * card there, so its `team` icon takes the one kind the row does not use, In Progress, whose
   * icon is the same 12px.
   */
  protected readonly cards = computed<readonly SummaryCard[]>(() => {
    const totals = this.totals();
    const numbers = this.numbers();
    const percents = this.percents();
    const lang = this.lang();

    const cards: readonly SummaryCard[] = [
      {
        kind: 'in-progress',
        icon: 'team',
        labelKey: 'team.summary.members',
        value: numbers.format(totals.members),
        changeKey: pluralKey('team.summary.withOpen', totals.withOpenTasks, lang),
        changeParams: { count: numbers.format(totals.withOpenTasks) },
        tone: 'neutral',
      },
      {
        kind: 'total',
        icon: 'dashboard',
        labelKey: 'team.summary.open',
        value: numbers.format(totals.open),
        changeKey: 'team.summary.inProgress',
        changeParams: { count: numbers.format(totals.inProgress) },
        tone: 'neutral',
      },
      {
        kind: 'completed',
        icon: 'done',
        labelKey: 'team.summary.completed',
        value: numbers.format(totals.done),
        changeKey: 'team.summary.completionRate',
        changeParams: { rate: percents.format(totals.completionRate) },
        tone: totals.done > 0 ? 'positive' : 'neutral',
      },
      {
        kind: 'overdue',
        icon: 'warning',
        labelKey: 'team.summary.overdue',
        value: numbers.format(totals.overdue),
        changeKey: 'team.summary.overdueShare',
        changeParams: { share: percents.format(totals.overdueShare) },
        tone: totals.overdue > 0 ? 'negative' : 'neutral',
      },
    ];
    return cards;
  });

  /** The people the search leaves, in the order of the grid. */
  protected readonly visible = computed(() =>
    filterMembers(this.members(), this.search.debouncedQuery()),
  );

  /** How many people are shown, in the digits of the language on screen. */
  protected readonly count = computed(() => this.numbers().format(this.visible().length));

  /** The message that counts the people shown, in the plural form their number takes. */
  protected readonly summaryKey = computed(() =>
    pluralKey('team.panel.summary', this.visible().length, this.lang()),
  );

  /** Translation key (scope included) of why loading failed; `undefined` while nothing is wrong. */
  protected readonly reasonKey = computed(() => {
    const error = this.store.error();
    return error ? `team.errors.${error instanceof AppError ? error.kind : 'unknown'}` : undefined;
  });

  /**
   * Something is still on its way: the tasks or the people, which are two requests. Until both
   * have arrived the page does not know who is on the team or what they have, so it shows grey
   * cards and not an empty state.
   */
  protected readonly loading = computed(() => this.store.loading() || this.store.usersLoading());

  /** Loaded, and there is nobody on the team. */
  protected readonly nobody = computed(() => !this.loading() && this.members().length === 0);

  /** Loaded, there are people, and the search leaves none of them. */
  protected readonly noMatches = computed(
    () => !this.loading() && this.members().length > 0 && this.visible().length === 0,
  );

  protected readonly skeletons = SKELETON_CARDS;

  /**
   * The line under a number while the number is on its way. A space that does not break keeps the
   * height of the line, so the cards do not grow when the numbers arrive, and says nothing, where
   * a line of zeros would claim that nobody has anything open.
   */
  protected readonly waiting = '\u00A0';

  /**
   * Goes to the task list with `member` as the one filter: the status, the priority and the search
   * of the header are cleared first, since any of them could hide some of the person's tasks.
   */
  protected open(member: TeamMember): void {
    this.store.clearFilters();
    this.store.setAssignee(member.id);
    void this.router.navigateByUrl('/tasks');
  }
}
