import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { MatMenuModule } from '@angular/material/menu';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';

import { LANGUAGES, LanguageCode } from '@core/i18n/language.service';
import { pluralKey } from '@shared/kernel/plural-key';
import { Icon } from '@shared/ui/icon/icon';
import { ICONS } from '@shared/ui/icon/icons';
import { SvgIcon } from '@shared/ui/icon/svg-icon';
import { injectActiveLang } from '@shared/utils/active-lang';
import { DEFAULT_SEARCH_SCOPE, SearchScope } from '../search-scope';

/**
 * The bar at the top (DESIGN 3.1 to 3.4): the logo, the search box, the bell and the account menu,
 * with the hamburger in front of them while the sidebar is a drawer.
 *
 * It only shows what it is given and says what the user did. The shell connects it to the search
 * store, the language, the drawers and the page that is open.
 *
 * On a phone the search box does not fit next to the rest, so it becomes an icon that expands
 * over the whole bar (8.7). The widths are chosen with CSS alone; the one thing that CSS cannot
 * do is move the focus into the box and back, which this class does.
 */
@Component({
  selector: 'app-header',
  imports: [Icon, MatMenuModule, RouterLink, SvgIcon, TranslocoPipe],
  templateUrl: './header.html',
  styleUrl: './header.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Header {
  /** The sidebar is a drawer, so the button that opens it is shown. */
  readonly showMenuButton = input(false);
  /** The drawer with the sidebar is open. */
  readonly menuOpen = input(false);
  /** The drawer with the recent activity is open. */
  readonly activityOpen = input(false);
  /** How many activities happened since the drawer was last open: the bell's badge. */
  readonly unreadActivity = input(0);
  /** The text of the search box. */
  readonly searchQuery = input('');
  /** What the box looks through on this page; it decides the words in the box and its name. */
  readonly searchScope = input<SearchScope>(DEFAULT_SEARCH_SCOPE);
  readonly language = input.required<LanguageCode>();
  /** The letters in the avatar. */
  readonly initials = input.required<string>();

  readonly menuToggle = output<void>();
  readonly activityToggle = output<void>();
  /** The text of the search box after a keystroke. */
  readonly searchChange = output<string>();
  readonly languageChange = output<LanguageCode>();

  protected readonly languages = LANGUAGES;
  protected readonly icons = ICONS;

  private readonly activeLang = injectActiveLang();

  /** `header.unread.<plural category>` for the badge's spoken text, e.g. "3 new activities". */
  protected readonly unreadKey = computed(() =>
    pluralKey('header.unread', this.unreadActivity(), this.activeLang()),
  );

  /** `header.search.<scope>.placeholder`, e.g. "Search team..." on the team page. */
  protected readonly searchPlaceholderKey = computed(
    () => `header.search.${this.searchScope()}.placeholder`,
  );

  /** `header.search.<scope>.label`, the name of the box for a screen reader. */
  protected readonly searchLabelKey = computed(() => `header.search.${this.searchScope()}.label`);

  /** What the badge shows; more than 9 does not fit the circle. */
  protected readonly unreadBadge = computed(() =>
    this.unreadActivity() > 9 ? '9+' : String(this.unreadActivity()),
  );

  /** On a phone: the search box has taken over the bar. Wider screens always show the box. */
  protected readonly searchOpen = signal(false);

  private readonly injector = inject(Injector);
  private readonly searchInput = viewChild.required<ElementRef<HTMLInputElement>>('searchInput');
  private readonly searchToggle = viewChild.required<ElementRef<HTMLButtonElement>>('searchToggle');

  protected onSearchInput(event: Event): void {
    this.searchChange.emit((event.target as HTMLInputElement).value);
  }

  protected openSearch(): void {
    this.searchOpen.set(true);
    // The box is hidden until the bar has been drawn again, and a hidden box cannot take focus.
    afterNextRender(() => this.searchInput().nativeElement.focus(), { injector: this.injector });
  }

  protected closeSearch(): void {
    this.searchOpen.set(false);
    afterNextRender(() => this.searchToggle().nativeElement.focus(), { injector: this.injector });
  }

  /**
   * Escape leaves the expanded box and keeps what was typed. Where the box is always there it has
   * nothing to leave, and the browser's own Escape, which clears a search field, is left alone.
   */
  protected onSearchEscape(event: Event): void {
    if (this.searchOpen()) {
      event.preventDefault();
      this.closeSearch();
    }
  }
}
