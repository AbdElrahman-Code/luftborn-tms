import { CdkScrollable } from '@angular/cdk/scrolling';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { render, screen, waitFor, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import ar from '../../../../../public/i18n/ar.json';
import en from '../../../../../public/i18n/en.json';
import { FakeBreakpointObserver, provideFakeBreakpoints } from '../../../../testing/breakpoints';
import { pressEscape } from '../../../../testing/keyboard';
import { provideMaterialTesting } from '../../../../testing/material';
import { stubScrolling } from '../../../../testing/scrolling';
import { UI_TEST_TIMEOUT_MS } from '../../../../testing/timeouts';
import { provideTestTransloco } from '../../../../testing/transloco';
import { routes } from '../../../app.routes';
import { TaskDialogService } from '../../../features/tasks/task-dialog.service';
import { LANGUAGE_STORAGE_KEY, LanguageService } from '../../i18n/language.service';
import { SearchStore } from '../../state/search.store';
import { provideMaterialDefaults } from '../../theme/provide-material-defaults';
import { Shell } from './shell';

describe('Shell', { timeout: UI_TEST_TIMEOUT_MS }, () => {
  const root = document.documentElement;
  const DESKTOP = 1280;
  const PHONE = 375;

  async function setUp(width = DESKTOP) {
    const viewport = new FakeBreakpointObserver(width);
    const view = await render(Shell, {
      providers: [
        provideRouter(routes),
        provideTestTransloco(),
        provideMaterialTesting(),
        provideMaterialDefaults(),
        provideFakeBreakpoints(viewport),
      ],
    });
    return { ...view, viewport, user: userEvent.setup() };
  }

  /** Goes to a page and lets the router and `routerLinkActive` catch up. */
  async function goTo(url: string, view: { fixture: { whenStable(): Promise<unknown> } }) {
    await TestBed.inject(Router).navigateByUrl(url);
    await view.fixture.whenStable();
  }

  const sidenav = () => document.getElementById('app-sidenav') as HTMLElement;
  const activityDrawer = () => document.getElementById('app-activity-drawer') as HTMLElement;
  const isOpen = (drawer: HTMLElement) => drawer.classList.contains('mat-drawer-opened');
  const menuButton = () => screen.getByRole('button', { name: en.header.menu });
  const bell = () => screen.getByRole('button', { name: en.header.activity });

  /** Waits for Material, which opens and closes a drawer one timer tick after it is asked to. */
  const waitUntilClosed = (drawer: HTMLElement) =>
    waitFor(() => expect(isOpen(drawer)).toBe(false));

  let scrollTo: ReturnType<typeof stubScrolling>;

  beforeEach(() => {
    localStorage.clear();
    scrollTo = stubScrolling();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    root.lang = 'en';
    root.removeAttribute('dir');
  });

  describe('landmarks', () => {
    it('has a banner, a navigation and a main region, and the main region is where the page goes', async () => {
      const view = await setUp();
      await goTo('/tasks', view);

      expect(screen.getByRole('banner')).toBeTruthy();
      expect(screen.getByRole('navigation', { name: en.nav.label })).toBeTruthy();
      const main = screen.getByRole('main');
      expect(main.id).toBe('main-content');
      expect(within(main).getByRole('heading', { level: 1, name: en.nav.tasks })).toBeTruthy();
    });

    it('has the elements that the header controls point at', async () => {
      await setUp(PHONE);

      expect(menuButton().getAttribute('aria-controls')).toBe(sidenav().id);
      expect(bell().getAttribute('aria-controls')).toBe(activityDrawer().id);
    });
  });

  describe('skip link', () => {
    it('is the first stop of the tab order', async () => {
      const { user } = await setUp();

      await user.tab();

      expect(document.activeElement).toBe(screen.getByRole('link', { name: en.app.skipToContent }));
    });

    it('moves focus to the page without navigating, which a plain #anchor would do under <base href>', async () => {
      const view = await setUp();
      await goTo('/tasks', view);
      const skip = screen.getByRole('link', { name: en.app.skipToContent });
      skip.focus();

      await view.user.keyboard('{Enter}');

      expect(document.activeElement).toBe(screen.getByRole('main'));
      expect(screen.getByRole('main').getAttribute('tabindex')).toBe('-1');
      expect(TestBed.inject(Router).url).toBe('/tasks');
    });
  });

  describe('on a desktop', () => {
    it('shows the sidebar as a fixed column that is always open', async () => {
      await setUp(DESKTOP);

      expect(sidenav().classList.contains('mat-drawer-side')).toBe(true);
      expect(isOpen(sidenav())).toBe(true);
      expect(document.querySelector('.mat-drawer-backdrop.mat-drawer-shown')).toBeNull();
    });

    it('is not a dialog, and has no menu button', async () => {
      await setUp(DESKTOP);

      expect(sidenav().hasAttribute('role')).toBe(false);
      expect(sidenav().hasAttribute('aria-modal')).toBe(false);
      expect(screen.queryByRole('button', { name: en.header.menu })).toBeNull();
    });

    it('cannot be closed with Escape', async () => {
      const { user } = await setUp(DESKTOP);
      await user.click(screen.getByRole('link', { name: en.nav.dashboard }));

      pressEscape();
      await new Promise((resolve) => setTimeout(resolve, 20));

      expect(isOpen(sidenav())).toBe(true);
    });
  });

  describe.each([
    ['a phone', PHONE],
    ['a tablet', 768],
    ['just under a desktop', 959],
  ])('on %s (%ipx)', (_label, width) => {
    it('keeps the sidebar in a drawer, closed, behind a menu button', async () => {
      await setUp(width);

      expect(sidenav().classList.contains('mat-drawer-over')).toBe(true);
      expect(isOpen(sidenav())).toBe(false);
      expect(menuButton().getAttribute('aria-expanded')).toBe('false');
    });

    it('opens it with the menu button, as a modal dialog that holds focus', async () => {
      const { user } = await setUp(width);

      await user.click(menuButton());

      await waitFor(() => expect(isOpen(sidenav())).toBe(true));
      expect(menuButton().getAttribute('aria-expanded')).toBe('true');
      expect(sidenav().getAttribute('role')).toBe('dialog');
      expect(sidenav().getAttribute('aria-modal')).toBe('true');
      expect(sidenav().getAttribute('aria-label')).toBe(en.header.menu);
      expect(document.querySelector('.mat-drawer-backdrop.mat-drawer-shown')).not.toBeNull();
      await waitFor(() => expect(sidenav().contains(document.activeElement)).toBe(true));
    });

    it('closes it with the menu button as well', async () => {
      const { user } = await setUp(width);
      await user.click(menuButton());
      await waitFor(() => expect(isOpen(sidenav())).toBe(true));

      await user.click(menuButton());

      await waitUntilClosed(sidenav());
      expect(menuButton().getAttribute('aria-expanded')).toBe('false');
    });

    it('closes it with Escape, and gives focus back to the menu button', async () => {
      const { user } = await setUp(width);
      await user.click(menuButton());
      await waitFor(() => expect(sidenav().contains(document.activeElement)).toBe(true));

      pressEscape();

      await waitUntilClosed(sidenav());
      await waitFor(() => expect(menuButton().getAttribute('aria-expanded')).toBe('false'));
      await waitFor(() => expect(document.activeElement).toBe(menuButton()));
    });

    it('closes it when the user clicks outside it', async () => {
      const { user } = await setUp(width);
      await user.click(menuButton());
      await waitFor(() => expect(isOpen(sidenav())).toBe(true));

      await user.click(document.querySelector('.mat-drawer-backdrop') as Element);

      await waitUntilClosed(sidenav());
      expect(menuButton().getAttribute('aria-expanded')).toBe('false');
    });

    it('closes it when a page is chosen, and opens that page', async () => {
      const view = await setUp(width);
      await view.user.click(menuButton());
      await waitFor(() => expect(isOpen(sidenav())).toBe(true));

      await view.user.click(screen.getByRole('link', { name: en.nav.team }));
      await view.fixture.whenStable();

      await waitUntilClosed(sidenav());
      expect(TestBed.inject(Router).url).toBe('/team');
      expect(within(screen.getByRole('main')).getByRole('heading', { level: 1 }).textContent).toBe(
        en.nav.team,
      );
    });

    it('closes it, and opens the task dialog, when New Task is pressed', async () => {
      const view = await setUp(width);
      const open = vi.spyOn(TestBed.inject(TaskDialogService), 'open');
      await view.user.click(menuButton());
      await waitFor(() => expect(isOpen(sidenav())).toBe(true));

      await view.user.click(screen.getByRole('button', { name: en.nav.newTask }));

      expect(open).toHaveBeenCalledOnce();
      await waitUntilClosed(sidenav());
    });
  });

  describe('when the window changes size', () => {
    it('turns the column into a drawer and the other way round', async () => {
      const { viewport, fixture } = await setUp(DESKTOP);
      expect(screen.queryByRole('button', { name: en.header.menu })).toBeNull();

      viewport.setWidth(PHONE);
      await fixture.whenStable();

      expect(sidenav().classList.contains('mat-drawer-over')).toBe(true);
      expect(menuButton()).toBeTruthy();
      await waitUntilClosed(sidenav());

      viewport.setWidth(DESKTOP);
      await fixture.whenStable();

      expect(sidenav().classList.contains('mat-drawer-side')).toBe(true);
      expect(isOpen(sidenav())).toBe(true);
      expect(screen.queryByRole('button', { name: en.header.menu })).toBeNull();
    });

    it('does not bring back a drawer that was open before the window was made wide', async () => {
      const { viewport, fixture, user } = await setUp(PHONE);
      await user.click(menuButton());
      await waitFor(() => expect(isOpen(sidenav())).toBe(true));

      viewport.setWidth(DESKTOP);
      await fixture.whenStable();
      viewport.setWidth(PHONE);
      await fixture.whenStable();

      await waitUntilClosed(sidenav());
      expect(menuButton().getAttribute('aria-expanded')).toBe('false');
    });
  });

  describe('navigation', () => {
    it('marks the open page as the current one', async () => {
      const view = await setUp();

      await goTo('/analytics', view);

      expect(
        screen.getByRole('link', { name: en.nav.analytics }).getAttribute('aria-current'),
      ).toBe('page');
      expect(
        screen.getByRole('link', { name: en.nav.dashboard }).hasAttribute('aria-current'),
      ).toBe(false);
    });

    it('shows Calendar as disabled and does not open anything when it is pressed', async () => {
      const view = await setUp();
      await goTo('/tasks', view);
      const calendar = screen.getByRole('button', { name: en.nav.calendar });

      await view.user.click(calendar);

      expect(calendar.getAttribute('aria-disabled')).toBe('true');
      expect(TestBed.inject(Router).url).toBe('/tasks');
    });

    it('opens the task dialog from New Task', async () => {
      const { user } = await setUp();
      const open = vi.spyOn(TestBed.inject(TaskDialogService), 'open');

      await user.click(screen.getByRole('button', { name: en.nav.newTask }));

      expect(open).toHaveBeenCalledOnce();
    });

    it('scrolls the content area back to the top for the new page', async () => {
      const view = await setUp();
      scrollTo.mockClear();

      await goTo('/team', view);

      expect(scrollTo).toHaveBeenCalledWith({ top: 0 });
      const [scrolled] = scrollTo.mock.contexts as CdkScrollable[];
      expect(scrolled.getElementRef().nativeElement.classList).toContain('mat-sidenav-content');
    });
  });

  describe('search', () => {
    it('hands what is typed to the search store', async () => {
      const { user } = await setUp();

      await user.type(screen.getByRole('searchbox', { name: en.header.search.label }), 'bug');

      expect(TestBed.inject(SearchStore).query()).toBe('bug');
    });

    it('shows what the store holds, for example after the filters were cleared', async () => {
      const { fixture } = await setUp();
      const store = TestBed.inject(SearchStore);
      store.query.set('login');
      await fixture.whenStable();

      expect(
        (screen.getByRole('searchbox', { name: en.header.search.label }) as HTMLInputElement).value,
      ).toBe('login');

      store.clear();
      await fixture.whenStable();

      expect(
        (screen.getByRole('searchbox', { name: en.header.search.label }) as HTMLInputElement).value,
      ).toBe('');
    });
  });

  describe('recent activity', () => {
    it('is a closed drawer to begin with', async () => {
      await setUp();

      expect(isOpen(activityDrawer())).toBe(false);
      expect(bell().getAttribute('aria-expanded')).toBe('false');
    });

    it('opens with the bell, from the end side, as a dialog named by its title', async () => {
      const { user } = await setUp(DESKTOP);

      await user.click(bell());

      await waitFor(() => expect(isOpen(activityDrawer())).toBe(true));
      expect(bell().getAttribute('aria-expanded')).toBe('true');
      expect(activityDrawer().classList.contains('mat-drawer-end')).toBe(true);
      expect(activityDrawer().classList.contains('mat-drawer-over')).toBe(true);
      expect(activityDrawer().getAttribute('role')).toBe('dialog');
      expect(activityDrawer().getAttribute('aria-modal')).toBe('true');
      const title = document.getElementById(activityDrawer().getAttribute('aria-labelledby') ?? '');
      expect(title?.textContent).toBe(en.activity.title);
      await waitFor(() => expect(activityDrawer().contains(document.activeElement)).toBe(true));
    });

    it('closes with its own close button', async () => {
      const { user } = await setUp();
      await user.click(bell());
      await waitFor(() => expect(isOpen(activityDrawer())).toBe(true));

      await user.click(screen.getByRole('button', { name: en.activity.close }));

      await waitUntilClosed(activityDrawer());
      expect(bell().getAttribute('aria-expanded')).toBe('false');
    });

    it('closes with Escape, and gives focus back to the bell', async () => {
      const { user } = await setUp();
      await user.click(bell());
      await waitFor(() => expect(activityDrawer().contains(document.activeElement)).toBe(true));

      pressEscape();

      await waitUntilClosed(activityDrawer());
      await waitFor(() => expect(document.activeElement).toBe(bell()));
    });

    it('closes when the user clicks outside it', async () => {
      const { user } = await setUp();
      await user.click(bell());
      await waitFor(() => expect(isOpen(activityDrawer())).toBe(true));

      await user.click(document.querySelector('.mat-drawer-backdrop') as Element);

      await waitUntilClosed(activityDrawer());
    });

    it('takes the place of the navigation drawer, and the other way round', async () => {
      const { user } = await setUp(PHONE);
      await user.click(menuButton());
      await waitFor(() => expect(isOpen(sidenav())).toBe(true));

      await user.click(bell());

      await waitFor(() => expect(isOpen(activityDrawer())).toBe(true));
      await waitUntilClosed(sidenav());

      await user.click(menuButton());

      await waitFor(() => expect(isOpen(sidenav())).toBe(true));
      await waitUntilClosed(activityDrawer());
    });
  });

  describe('language', () => {
    async function chooseArabic(user: ReturnType<typeof userEvent.setup>) {
      await user.click(screen.getByRole('button', { name: 'Account menu (JD)' }));
      await user.click(await screen.findByRole('menuitemradio', { name: 'العربية' }));
    }

    it('turns the whole app into Arabic, right to left, and remembers the choice', async () => {
      const view = await setUp();
      await goTo('/tasks', view);

      await chooseArabic(view.user);

      expect(await screen.findByRole('link', { name: ar.nav.tasks })).toBeTruthy();
      expect(
        within(screen.getByRole('main')).getByRole('heading', { level: 1, name: ar.nav.tasks }),
      ).toBeTruthy();
      expect(screen.getByRole('searchbox', { name: ar.header.search.label })).toBeTruthy();
      expect(root.lang).toBe('ar');
      expect(root.dir).toBe('rtl');
      expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('ar');
    });

    it('says so, and stays as it is, when the language cannot be loaded', async () => {
      vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      const view = await setUp();
      vi.spyOn(TestBed.inject(LanguageService), 'use').mockRejectedValue(new Error('offline'));

      await chooseArabic(view.user);

      expect(await screen.findByText(en.settings.language.failed)).toBeTruthy();
      expect(root.dir).not.toBe('rtl');
      expect(screen.getByRole('link', { name: en.nav.tasks })).toBeTruthy();
    });
  });
});
