import { LiveAnnouncer } from '@angular/cdk/a11y';
import { BreakpointObserver } from '@angular/cdk/layout';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { MatSidenavContent, MatSidenavModule } from '@angular/material/sidenav';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { filter, map, skip } from 'rxjs';

import { LanguageCode, LanguageService } from '@core/i18n/language.service';
import { ActivityFeed } from '@core/state/activity-feed';
import { SearchStore } from '@core/state/search.store';
import { ACTIVITY_DRAWER_TITLE_ID, ActivityDrawer } from '../activity-drawer/activity-drawer';
import { countUnread } from '../activity-drawer/activity-time';
import { Header } from '../header/header';
import { NEW_TASK_ACTION } from '../new-task-action';
import { DEFAULT_SEARCH_SCOPE, searchScopeOf } from '../search-scope';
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
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  private readonly announcer = inject(LiveAnnouncer);
  /** Provided by the tasks feature; the shell itself knows no feature (see NEW_TASK_ACTION). */
  protected readonly newTaskAction = inject(NEW_TASK_ACTION, { optional: true });
  private readonly activityFeed = inject(ActivityFeed, { optional: true });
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

  /** A page is open: the router has finished with it, lazy chunk and all. */
  private readonly navigationEnd$ = this.router.events.pipe(
    filter((event) => event instanceof NavigationEnd),
  );

  /**
   * What the search box looks through on this page, as the route declares it in `data.search`. The
   * shell reads the data and the header only gets the answer, so the header knows no route.
   */
  protected readonly searchScope = toSignal(
    this.navigationEnd$.pipe(map(() => searchScopeOf(this.router.routerState.snapshot.root))),
    { initialValue: DEFAULT_SEARCH_SCOPE },
  );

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

  /** The newest event when the drawer was last opened or closed: everything after it is new. */
  private readonly lastSeenActivityId = signal<string | null>(null);

  /** The bell's badge: what happened since the drawer was last open. Nothing while it is open. */
  protected readonly unreadActivity = computed(() =>
    this.activityOpen()
      ? 0
      : countUnread(this.activityFeed?.events() ?? [], this.lastSeenActivityId()),
  );

  constructor() {
    // The page scrolls inside the content area, which the router knows nothing about. Without this
    // a new page would open as far down as the previous one was scrolled.
    this.navigationEnd$
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.content().scrollTo({ top: 0 }));

    // After a page change (not on the first page of the visit, where focus belongs at the top of
    // the document), keyboard and screen reader users would stay on the link they pressed, with no
    // sign that anything changed. Focus moves to the page and its heading is announced.
    this.navigationEnd$
      .pipe(skip(1), takeUntilDestroyed())
      .subscribe(() => afterNextRender(() => this.focusPage(), { injector: this.injector }));
  }

  private focusPage(): void {
    const main = this.main().nativeElement;
    main.focus({ preventScroll: true });
    const heading = main.querySelector('h1')?.textContent?.trim();
    if (heading) {
      void this.announcer.announce(heading, 'polite');
    }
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
    this.setActivityOpen(!this.activityOpen());
  }

  /**
   * Opens or closes the activity drawer. Both count as having seen the list: what arrives while it
   * is open is on screen, so only what comes after it closed is new.
   */
  protected setActivityOpen(open: boolean): void {
    this.lastSeenActivityId.set(this.activityFeed?.events()[0]?.id ?? null);
    this.activityOpen.set(open);
  }

  protected openNewTask(): void {
    this.menuOpen.set(false);
    this.newTaskAction?.();
  }

  protected async changeLanguage(code: LanguageCode): Promise<void> {
    await this.language.switchTo(code);
  }
}
