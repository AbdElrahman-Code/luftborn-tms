import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

import { BoardPage, TaskStore } from '@features/tasks';
import { StatCard } from '@shared/ui/stat-card/stat-card';
import { injectActiveLang } from '@shared/utils/active-lang';
import { buildStatCards } from './stat-cards';

/**
 * The dashboard (DESIGN 2): the row of four stat cards above the tasks feature's board and its
 * filter bar, under the page's heading. Figma shows no heading, so it is there for screen readers
 * only.
 */
@Component({
  selector: 'app-dashboard',
  imports: [BoardPage, StatCard, TranslocoPipe],
  template: `
    <h1 class="tms-visually-hidden">{{ 'nav.dashboard' | transloco }}</h1>
    <section class="stats" [attr.aria-label]="'dashboard.stats.label' | transloco">
      <ul class="stat-list" role="list">
        @for (card of cards(); track card.kind) {
          <li class="stat-item">
            <app-stat-card
              [kind]="card.kind"
              [icon]="card.icon"
              [label]="card.labelKey | transloco"
              [value]="failed() ? undefined : numbers().format(card.value)"
              [change]="
                card.changeKey
                  ? (card.changeKey | transloco: { change: card.changeValue })
                  : card.changeText
              "
              [tone]="card.tone"
              [loading]="store.loading()"
            />
          </li>
        }
      </ul>
    </section>
    <app-board-page />
  `,
  styleUrl: './dashboard.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Dashboard {
  protected readonly store = inject(TaskStore);
  private readonly lang = injectActiveLang();

  protected readonly cards = computed(() =>
    buildStatCards(this.store.stats(), this.store.statistics()),
  );

  /** The tasks could not be loaded, so the counts are unknown rather than zero. */
  protected readonly failed = computed(() => this.store.error() !== undefined);

  /** Numbers in the digits of the active language. */
  protected readonly numbers = computed(() => new Intl.NumberFormat(this.lang()));
}
