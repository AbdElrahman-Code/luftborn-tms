import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { TranslocoPipe } from '@jsverse/transloco';

import { injectActiveLang } from '@shared/utils/active-lang';
import { NOW } from '@shared/utils/clock';
import { ActivityEntry, ActivityFeed } from '@core/state/activity-feed';
import { relativeTime } from './activity-time';

/** The id of the title, which the shell points the drawer's `aria-labelledby` at. */
export const ACTIVITY_DRAWER_TITLE_ID = 'activity-drawer-title';

/** One line of the list, ready for the template. */
interface ActivityLine {
  readonly entry: ActivityEntry;
  readonly when: string;
}

/**
 * The content of the drawer that the bell opens: what happened to the tasks in this session,
 * newest first, each line with how long ago it was in the active language.
 *
 * It reads the {@link ActivityFeed} port. Core declares it and the tasks feature provides it, so
 * the drawer knows no feature; without a provider it shows its empty state.
 */
@Component({
  selector: 'app-activity-drawer',
  imports: [MatIconModule, TranslocoPipe],
  templateUrl: './activity-drawer.html',
  styleUrl: './activity-drawer.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ActivityDrawer {
  private readonly feed = inject(ActivityFeed, { optional: true });
  private readonly now = inject(NOW);
  private readonly lang = injectActiveLang();

  protected readonly titleId = ACTIVITY_DRAWER_TITLE_ID;

  /**
   * Whether the drawer is open. The times are worded again each time it opens, so "now" does not
   * stay "now" for an hour.
   */
  readonly open = input(false);

  /** The close button was pressed. */
  readonly closed = output<void>();

  protected readonly lines = computed<readonly ActivityLine[]>(() => {
    this.open();
    const now = this.now();
    const lang = this.lang();
    return (this.feed?.events() ?? []).map((entry) => ({
      entry,
      when: relativeTime(entry.at, now, lang),
    }));
  });
}
