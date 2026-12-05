import { BreakpointObserver } from '@angular/cdk/layout';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { MatSidenavContent, MatSidenavModule } from '@angular/material/sidenav';
import { MatSnackBar } from '@angular/material/snack-bar';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { filter, map } from 'rxjs';

import { TaskDialogService } from '../../../features/tasks/task-dialog.service';
import { LanguageCode, LanguageService } from '../../i18n/language.service';
import { SearchStore } from '../../state/search.store';
import { ACTIVITY_DRAWER_TITLE_ID, ActivityDrawer } from '../activity-drawer/activity-drawer';
import { Header } from '../header/header';
import { Sidebar } from '../sidebar/sidebar';

/** From this width the sidebar is a fixed column; below it, a drawer behind the hamburger. */
const SIDEBAR_COLUMN_QUERY = '(min-width: 960px)';

/**
 * The frame of every page: the header on top, the sidebar on the side and the routed page in the
 * middle (DESIGN 2). It is the one smart part of the layout: it connects the header and the
 * sidebar to the stores and services, and decides how the sidebar is shown.
 *
 * The page scrolls inside `mat-sidenav-content`, and the header stays above it. That is also what
 * gives a drawer the height of the screen and not of the page behind it.
 */
@Component({
  selector: 'app-shell',
  imports: [MatSidenavModule, RouterOutlet, TranslocoPipe, ActivityDrawer, Header, Sidebar],
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Shell {
  private readonly breakpoints = inject(BreakpointObserver);
  private readonly taskDialog = inject(TaskDialogService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly transloco = inject(TranslocoService);
  protected readonly language = inject(LanguageService);
  protected readonly search = inject(SearchStore);

  private readonly main = viewChild.required<ElementRef<HTMLElement>>('main');
  private readonly content = viewChild.required(MatSidenavContent);

  /** The demo has no accounts. This is the avatar that Figma draws (DESIGN 3.4). */
  protected readonly userInitials = 'JD';
  protected readonly activityTitleId = ACTIVITY_DRAWER_TITLE_ID;

  /** The sidebar is a fixed column. Below that width it is a drawer. */
  protected readonly sidebarIsColumn = toSignal(
    this.breakpoints.observe(SIDEBAR_COLUMN_QUERY).pipe(map((state) => state.matches)),
    { initialValue: this.breakpoints.isMatched(SIDEBAR_COLUMN_QUERY) },
  );
  protected readonly sidenavMode = computed(() => (this.sidebarIsColumn() ? 'side' : 'over'));

  /**
   * Whether the sidebar drawer is open. It starts closed, and closes again whenever the layout
   * switches between column and drawer, so that a drawer opened on a phone does not come back
   * open after the window has been made wide and narrow again.
   */
  protected readonly menuOpen = linkedSignal({
    source: this.sidebarIsColumn,
    computation: () => false,
  });
  protected readonly sidenavOpened = computed(() => this.sidebarIsColumn() || this.menuOpen());

  protected readonly activityOpen = signal(false);

  constructor() {
    // The page scrolls inside the content area, which the router knows nothing about. Without this
    // a new page would open as far down as the previous one was scrolled.
    inject(Router)
      .events.pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.content().scrollTo({ top: 0 }));
  }

  /**
   * Moves focus to the page. The link cannot work as a plain `#main-content` anchor: `<base href>`
   * makes the browser read that as a navigation to `/#main-content`.
   */
  protected skipToContent(event: Event): void {
    event.preventDefault();
    this.main().nativeElement.focus();
  }

  protected toggleMenu(): void {
    this.activityOpen.set(false);
    this.menuOpen.update((open) => !open);
  }

  protected toggleActivity(): void {
    this.menuOpen.set(false);
    this.activityOpen.update((open) => !open);
  }

  protected openNewTask(): void {
    this.menuOpen.set(false);
    this.taskDialog.open();
  }

  protected async changeLanguage(code: LanguageCode): Promise<void> {
    try {
      await this.language.use(code);
    } catch (error) {
      console.warn('[shell] could not switch the language', error);
      this.snackBar.open(this.transloco.translate('settings.language.failed'));
    }
  }
}
