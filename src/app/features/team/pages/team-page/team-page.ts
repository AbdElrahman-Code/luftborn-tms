import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { Router } from '@angular/router';
import { provideTranslocoScope, TranslocoPipe } from '@jsverse/transloco';

import { AppError } from '@core/http/app-error';
import { SearchStore } from '@core/state/search.store';
import { TaskStore } from '@features/tasks';
import { EmptyState } from '@shared/ui/empty-state/empty-state';
import { ErrorBanner } from '@shared/ui/error-banner/error-banner';
import { Panel } from '@shared/ui/panel/panel';
import { injectActiveLang } from '@shared/utils/active-lang';
import { pluralKey } from '@shared/utils/plural-key';
import { filterMembers } from '../../domain/filter-members';
import { teamMembers } from '../../domain/team-members';
import type { TeamMember } from '../../domain/team-members';
import { MemberCard } from '../../ui/member-card/member-card';
import { MemberCardSkeleton } from '../../ui/member-card-skeleton/member-card-skeleton';

/** Cards of grey that stand in while the team loads: two rows of the three-column grid. */
const SKELETON_CARDS: readonly number[] = [0, 1, 2, 3, 4, 5];

/**
 * The team (route `/team`): a card for each person with the tasks they have, in a panel like a
 * column of the board, the person with the most open tasks first.
 *
 * The people are the users of the task store, and what they have is counted from every task the
 * store holds, so the filters of the board and the list do not change the numbers. The search box
 * of the header narrows the cards by name, through the same {@link SearchStore} that narrows the
 * tasks. Choosing a person goes to `/tasks` with that person as the only filter. The numbers come
 * from the pure functions of `domain/`; this page only chooses words and layout. While the tasks
 * or the people load, grey cards stand where the cards will be; a failed load is an alert with
 * "Try again"; no people, or no one who matches the search, say so instead of showing an empty
 * panel.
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

  private readonly members = computed(() =>
    teamMembers(this.store.users(), this.store.tasks(), this.store.overdueIds()),
  );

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
   * Goes to the task list with `member` as the one filter: the status, the priority and the search
   * of the header are cleared first, since any of them could hide some of the person's tasks.
   */
  protected open(member: TeamMember): void {
    this.store.clearFilters();
    this.store.setAssignee(member.id);
    void this.router.navigateByUrl('/tasks');
  }
}
