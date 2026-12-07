import { render, screen, waitFor, within } from '@testing-library/angular';
import { ICONS } from '@shared/ui/icon/icons';
import userEvent from '@testing-library/user-event';
import { provideRouter } from '@angular/router';

import ar from '../../../../../public/i18n/ar.json';
import en from '../../../../../public/i18n/en.json';
import { pressEscape } from '@testing/keyboard';
import { provideMaterialTesting } from '@testing/material';
import { UI_TEST_TIMEOUT_MS } from '@testing/timeouts';
import { provideTestTransloco, switchTestLanguage } from '@testing/transloco';
import { Header } from './header';

describe('Header', { timeout: UI_TEST_TIMEOUT_MS }, () => {
  async function setUp(inputs: Record<string, unknown> = {}) {
    const outputs = {
      menuToggle: vi.fn(),
      activityToggle: vi.fn(),
      searchChange: vi.fn(),
      languageChange: vi.fn(),
    };
    const view = await render(Header, {
      inputs: { language: 'en', initials: 'JD', ...inputs },
      on: outputs,
      providers: [provideRouter([]), provideTestTransloco(), provideMaterialTesting()],
    });
    return { ...view, ...outputs, user: userEvent.setup() };
  }

  /**
   * The search box. It is a text field of its own kind, so it is found by that role. Its name is
   * the one for what it looks through, which is the tasks unless the test says otherwise.
   */
  function searchBox(name: string = en.header.search.tasks.label): HTMLInputElement {
    return screen.getByRole('searchbox', { name });
  }

  it('is the banner of the page', async () => {
    await setUp();

    expect(screen.getByRole('banner')).toBeTruthy();
  });

  describe('logo', () => {
    it('is a link to the dashboard, named by its title', async () => {
      await setUp();

      expect(screen.getByRole('link', { name: en.header.logo }).getAttribute('href')).toBe(
        '/dashboard',
      );
    });
  });

  describe('menu button', () => {
    it('is absent while the sidebar is a column', async () => {
      await setUp();

      expect(screen.queryByRole('button', { name: en.header.menu })).toBeNull();
    });

    it('is there while the sidebar is a drawer, and says that it opens that drawer', async () => {
      await setUp({ showMenuButton: true });

      const button = screen.getByRole('button', { name: en.header.menu });

      expect(button.getAttribute('aria-expanded')).toBe('false');
      expect(button.getAttribute('aria-controls')).toBe('app-sidenav');
    });

    it('says that the drawer is open when it is', async () => {
      await setUp({ showMenuButton: true, menuOpen: true });

      expect(
        screen.getByRole('button', { name: en.header.menu }).getAttribute('aria-expanded'),
      ).toBe('true');
    });

    it('says that it was pressed', async () => {
      const { user, menuToggle } = await setUp({ showMenuButton: true });

      await user.click(screen.getByRole('button', { name: en.header.menu }));

      expect(menuToggle).toHaveBeenCalledOnce();
    });
  });

  describe('search', () => {
    it('is a landmark with a labelled search field', async () => {
      await setUp();

      expect(screen.getByRole('search')).toBeTruthy();
      expect(searchBox().placeholder).toBe(`${ICONS.search} ${en.header.search.tasks.placeholder}`);
    });

    it('says that it looks through the team, in its words and its name, when it is told so', async () => {
      await setUp({ searchScope: 'team' });

      expect(searchBox(en.header.search.team.label).placeholder).toBe(
        `${ICONS.search} ${en.header.search.team.placeholder}`,
      );
      expect(screen.queryByRole('searchbox', { name: en.header.search.tasks.label })).toBeNull();
    });

    it('changes its words and its name when the page changes', async () => {
      const { fixture } = await setUp({ searchScope: 'team' });

      fixture.componentRef.setInput('searchScope', 'tasks');
      await fixture.whenStable();

      expect(searchBox().placeholder).toBe(`${ICONS.search} ${en.header.search.tasks.placeholder}`);
      expect(screen.queryByRole('searchbox', { name: en.header.search.team.label })).toBeNull();
    });

    it('shows the text it is given', async () => {
      await setUp({ searchQuery: 'login' });

      expect(searchBox().value).toBe('login');
    });

    it('says what the box holds after every keystroke', async () => {
      const { user, searchChange } = await setUp();

      await user.type(searchBox(), 'bug');

      expect(searchChange.mock.calls).toEqual([['b'], ['bu'], ['bug']]);
    });

    it('says that the box is empty when the text is cleared', async () => {
      const { user, searchChange } = await setUp({ searchQuery: 'x' });

      await user.clear(searchBox());

      expect(searchChange).toHaveBeenLastCalledWith('');
    });
  });

  describe('search on a phone', () => {
    // The widths are chosen by CSS, which jsdom does not run. These tests cover what the class does
    // on its own: expanding, and the focus that goes into the box and comes back.
    const openToggle = () => screen.getByLabelText(en.header.search.open);
    const backButton = () => screen.getByLabelText(en.header.search.close);

    it('starts collapsed', async () => {
      const { container } = await setUp();

      expect(openToggle().getAttribute('aria-expanded')).toBe('false');
      expect(container.querySelector('.header--search-open')).toBeNull();
    });

    it('expands over the bar and puts the cursor in the box', async () => {
      const { user, container } = await setUp();

      await user.click(openToggle());

      expect(openToggle().getAttribute('aria-expanded')).toBe('true');
      expect(container.querySelector('.header--search-open')).not.toBeNull();
      await waitFor(() => expect(document.activeElement).toBe(searchBox()));
    });

    it('collapses with the back button and returns focus to the icon that opened it', async () => {
      const { user, container } = await setUp();
      await user.click(openToggle());

      await user.click(backButton());

      expect(container.querySelector('.header--search-open')).toBeNull();
      expect(openToggle().getAttribute('aria-expanded')).toBe('false');
      await waitFor(() => expect(document.activeElement).toBe(openToggle()));
    });

    it('collapses on Escape, and keeps what was typed', async () => {
      const { user, container, searchChange } = await setUp({ searchQuery: 'login' });
      await user.click(openToggle());
      await waitFor(() => expect(document.activeElement).toBe(searchBox()));

      const browserMayClear = pressEscape();

      expect(container.querySelector('.header--search-open')).toBeNull();
      expect(searchBox().value).toBe('login');
      expect(searchChange).not.toHaveBeenCalled();
      // A search field clears itself on Escape in Chrome and Safari, which jsdom does not do. The
      // key has to be taken from the browser for what was typed to stay.
      expect(browserMayClear).toBe(false);
    });

    it('does not leave the box on Escape when it was never expanded', async () => {
      const { user } = await setUp();
      await user.click(searchBox());

      const browserMayClear = pressEscape();

      expect(document.activeElement).toBe(searchBox());
      // Where the box is always there, the browser's own Escape (it clears the field) stays.
      expect(browserMayClear).toBe(true);
    });

    it('shows on the icon that a search is active while the box is collapsed', async () => {
      await setUp({ searchQuery: 'login' });

      expect(openToggle().classList.contains('search-toggle--filled')).toBe(true);
    });

    it('does not show it when the box is empty', async () => {
      await setUp();

      expect(openToggle().classList.contains('search-toggle--filled')).toBe(false);
    });

    it('mirrors the back arrow in right-to-left layouts', async () => {
      await setUp();

      expect(backButton().querySelector('app-svg-icon')?.classList.contains('tms-mirror-rtl')).toBe(
        true,
      );
    });
  });

  describe('bell', () => {
    it('is a button named "Recent activity" that controls the activity drawer', async () => {
      await setUp();

      const bell = screen.getByRole('button', { name: en.header.activity });

      expect(bell.getAttribute('aria-expanded')).toBe('false');
      expect(bell.getAttribute('aria-haspopup')).toBe('dialog');
      expect(bell.getAttribute('aria-controls')).toBe('app-activity-drawer');
    });

    it('says that the drawer is open when it is', async () => {
      await setUp({ activityOpen: true });

      expect(
        screen.getByRole('button', { name: en.header.activity }).getAttribute('aria-expanded'),
      ).toBe('true');
    });

    it('says that it was pressed', async () => {
      const { user, activityToggle } = await setUp();

      await user.click(screen.getByRole('button', { name: en.header.activity }));

      expect(activityToggle).toHaveBeenCalledOnce();
    });
  });

  describe('account menu', () => {
    it('is named after the initials that it shows, so that speech input can say them', async () => {
      await setUp();

      const avatar = screen.getByRole('button', { name: 'JD, account menu' });

      expect(avatar.textContent?.trim()).toBe('JD');
      expect(avatar.getAttribute('aria-haspopup')).toBe('menu');
    });

    it('starts its name with the visible initials, in Arabic too (WCAG 2.5.3 Label in Name)', async () => {
      await setUp();
      await switchTestLanguage('ar');

      const avatar = await screen.findByRole('button', { name: /^JD/ });

      expect(avatar.getAttribute('aria-label')).toBe(
        ar.header.accountMenu.replace('{{ initials }}', 'JD'),
      );
    });

    it('offers both languages by their own names, and marks the active one', async () => {
      const { user } = await setUp();

      await user.click(screen.getByRole('button', { name: 'JD, account menu' }));

      const group = await screen.findByRole('group', { name: en.header.language });
      const english = within(group).getByRole('menuitemradio', { name: 'English' });
      const arabic = within(group).getByRole('menuitemradio', { name: 'العربية' });
      expect(english.getAttribute('aria-checked')).toBe('true');
      expect(arabic.getAttribute('aria-checked')).toBe('false');
      expect(english.getAttribute('lang')).toBe('en');
      expect(arabic.getAttribute('lang')).toBe('ar');
    });

    it('marks Arabic as the active one when it is', async () => {
      const { user } = await setUp({ language: 'ar' });

      await user.click(screen.getByRole('button', { name: 'JD, account menu' }));

      expect(
        (await screen.findByRole('menuitemradio', { name: 'العربية' })).getAttribute(
          'aria-checked',
        ),
      ).toBe('true');
      expect(
        screen.getByRole('menuitemradio', { name: 'English' }).getAttribute('aria-checked'),
      ).toBe('false');
    });

    it('says which language was chosen, and closes', async () => {
      const { user, languageChange } = await setUp();
      await user.click(screen.getByRole('button', { name: 'JD, account menu' }));

      await user.click(await screen.findByRole('menuitemradio', { name: 'العربية' }));

      expect(languageChange).toHaveBeenCalledExactlyOnceWith('ar');
      await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
    });

    it('closes on Escape and gives focus back to the avatar', async () => {
      const { user } = await setUp();
      const avatar = screen.getByRole('button', { name: 'JD, account menu' });
      await user.click(avatar);
      await screen.findByRole('menu');

      pressEscape();

      await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
      await waitFor(() => expect(document.activeElement).toBe(avatar));
    });
  });

  it('follows the language of the app', async () => {
    const { fixture } = await setUp({ language: 'ar' });

    await switchTestLanguage('ar');
    await fixture.whenStable();

    expect(screen.getByRole('link', { name: ar.header.logo })).toBeTruthy();
    expect(screen.getByRole('searchbox', { name: ar.header.search.tasks.label })).toBeTruthy();
    expect(screen.getByRole('button', { name: ar.header.activity })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'JD، قائمة الحساب' })).toBeTruthy();
  });

  it('says in Arabic too what the box looks through on the team page', async () => {
    const { fixture } = await setUp({ language: 'ar', searchScope: 'team' });

    await switchTestLanguage('ar');
    await fixture.whenStable();

    expect(searchBox(ar.header.search.team.label).placeholder).toBe(
      `${ICONS.search} ${ar.header.search.team.placeholder}`,
    );
  });
});
