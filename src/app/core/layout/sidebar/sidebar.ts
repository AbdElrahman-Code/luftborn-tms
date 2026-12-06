import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';

import { NAV_ITEMS } from '../nav-items';

/**
 * The navigation and the "New Task" button (DESIGN 3.5 and 3.6). It knows nothing of the layout
 * around it: the shell decides whether it sits in a fixed column or in a drawer.
 */
@Component({
  selector: 'app-sidebar',
  imports: [MatIconModule, MatTooltipModule, RouterLink, RouterLinkActive, TranslocoPipe],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Sidebar {
  protected readonly items = NAV_ITEMS;

  /** Whether there is anything that "New Task" could open. */
  readonly showNewTask = input(true);

  /** A page was chosen in the navigation. A drawer closes then. */
  readonly navigated = output<void>();

  /** "New Task" was pressed. */
  readonly newTask = output<void>();
}
