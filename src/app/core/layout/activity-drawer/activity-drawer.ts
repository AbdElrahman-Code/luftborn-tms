import { ChangeDetectionStrategy, Component, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { TranslocoPipe } from '@jsverse/transloco';

/** The id of the title, which the shell points the drawer's `aria-labelledby` at. */
export const ACTIVITY_DRAWER_TITLE_ID = 'activity-drawer-title';

/**
 * The content of the drawer that the bell opens: the recent activity of the tasks.
 *
 * Placeholder: the feed is not there yet, so it says that nothing happened. The title and the
 * close button are in place, so that the drawer behaves like the finished one.
 */
@Component({
  selector: 'app-activity-drawer',
  imports: [MatIconModule, TranslocoPipe],
  templateUrl: './activity-drawer.html',
  styleUrl: './activity-drawer.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ActivityDrawer {
  protected readonly titleId = ACTIVITY_DRAWER_TITLE_ID;

  /** The close button was pressed. */
  readonly closed = output<void>();
}
