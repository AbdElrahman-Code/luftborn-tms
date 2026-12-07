import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import ar from '../../../../../public/i18n/ar.json';
import en from '../../../../../public/i18n/en.json';
import { provideMaterialTesting } from '@testing/material';
import { UI_TEST_TIMEOUT_MS } from '@testing/timeouts';
import { provideTestTransloco, switchTestLanguage } from '@testing/transloco';
import { routes } from '../../../app.routes';
import { NAV_ITEMS } from '../nav-items';
import { Sidebar } from './sidebar';

describe('Sidebar', { timeout: UI_TEST_TIMEOUT_MS }, () => {
  async function setUp() {
    const navigated = vi.fn();
    const newTask = vi.fn();
    const view = await render(Sidebar, {
      providers: [provideRouter(routes), provideTestTransloco(), provideMaterialTesting()],
      on: { navigated, newTask },
    });
    return { ...view, navigated, newTask, user: userEvent.setup() };
  }

  /** Goes to a page and lets `routerLinkActive` catch up. */
  async function goTo(url: string, view: { fixture: { whenStable(): Promise<unknown> } }) {
    await TestBed.inject(Router).navigateByUrl(url);
    await view.fixture.whenStable();
  }

  it('is a navigation landmark with a name', async () => {
    await setUp();

    expect(screen.getByRole('navigation', { name: en.nav.label })).toBeTruthy();
  });

  it('lists the six pages of the design in order', async () => {
    await setUp();

    const labels = within(screen.getByRole('list'))
      .getAllByRole('listitem')
      .map((item) => item.textContent?.replace(/\s+/g, ' ').trim());

    expect(labels).toEqual([
      expect.stringContaining(en.nav.dashboard),
      expect.stringContaining(en.nav.tasks),
      expect.stringContaining(en.nav.calendar),
      expect.stringContaining(en.nav.analytics),
      expect.stringContaining(en.nav.team),
      expect.stringContaining(en.nav.settings),
    ]);
    expect(NAV_ITEMS).toHaveLength(6);
  });

  it.each([
    [en.nav.dashboard, '/dashboard'],
    [en.nav.tasks, '/tasks'],
    [en.nav.analytics, '/analytics'],
    [en.nav.team, '/team'],
    [en.nav.settings, '/settings'],
  ])('links %s to %s', async (name, href) => {
    await setUp();

    expect(screen.getByRole('link', { name }).getAttribute('href')).toBe(href);
  });

  it('marks the page that is open as the current one, and only that page', async () => {
    const view = await setUp();

    await goTo('/tasks', view);

    const current = screen.getByRole('link', { name: en.nav.tasks });
    expect(current.getAttribute('aria-current')).toBe('page');
    expect(current.classList.contains('nav-item--active')).toBe(true);
    for (const name of [en.nav.dashboard, en.nav.analytics, en.nav.team, en.nav.settings]) {
      const other = screen.getByRole('link', { name });
      expect(other.hasAttribute('aria-current'), name).toBe(false);
      expect(other.classList.contains('nav-item--active'), name).toBe(false);
    }
  });

  it('moves the mark when another page is opened', async () => {
    const view = await setUp();
    await goTo('/tasks', view);

    await goTo('/team', view);

    expect(screen.getByRole('link', { name: en.nav.team }).getAttribute('aria-current')).toBe(
      'page',
    );
    expect(screen.getByRole('link', { name: en.nav.tasks }).hasAttribute('aria-current')).toBe(
      false,
    );
  });

  it('says that a page was chosen when its link is followed', async () => {
    const { user, navigated } = await setUp();

    await user.click(screen.getByRole('link', { name: en.nav.team }));

    expect(navigated).toHaveBeenCalledOnce();
  });

  describe('the Calendar item, whose page does not exist', () => {
    it('is a button and not a link, and says that it is disabled', async () => {
      await setUp();

      const calendar = screen.getByRole('button', { name: en.nav.calendar });

      expect(calendar.getAttribute('aria-disabled')).toBe('true');
      expect(screen.queryByRole('link', { name: en.nav.calendar })).toBeNull();
    });

    it('stays in the tab order, so that its tooltip can be reached with the keyboard', async () => {
      await setUp();

      const calendar = screen.getByRole('button', { name: en.nav.calendar });

      expect(calendar.hasAttribute('disabled')).toBe(false);
      expect(calendar.tabIndex).toBe(0);
    });

    it('does nothing when it is pressed', async () => {
      const view = await setUp();
      await goTo('/tasks', view);

      await view.user.click(screen.getByRole('button', { name: en.nav.calendar }));

      expect(TestBed.inject(Router).url).toBe('/tasks');
      expect(view.navigated).not.toHaveBeenCalled();
    });

    it('is described by "Coming soon", for screen readers', async () => {
      await setUp();

      const calendar = screen.getByRole('button', { name: en.nav.calendar });
      const description = document.getElementById(calendar.getAttribute('aria-describedby') ?? '');

      expect(description?.textContent?.trim()).toBe(en.nav.comingSoon);
    });

    it('shows "Coming soon" as its own visible hint next to it, without the Material tooltip', async () => {
      await setUp();

      const calendar = screen.getByRole('button', { name: en.nav.calendar });
      const hint = screen.getByRole('tooltip', { hidden: true });

      expect(hint.id).toBe(calendar.getAttribute('aria-describedby'));
      expect(hint.textContent?.trim()).toBe(en.nav.comingSoon);
      // The hint sits beside the button, not inside it, so it is not part of the button's name.
      expect(calendar.contains(hint)).toBe(false);
      expect(document.querySelector('.mat-mdc-tooltip-trigger')).toBeNull();
    });

    it('lets Escape put the hint away, and brings it back once focus has left (WCAG 1.4.13)', async () => {
      const { user } = await setUp();
      const calendar = screen.getByRole('button', { name: en.nav.calendar });
      const hint = screen.getByRole('tooltip', { hidden: true });

      calendar.focus();
      await user.keyboard('{Escape}');
      expect(hint.classList).toContain('soon-hint--dismissed');

      await user.tab();
      expect(hint.classList).not.toContain('soon-hint--dismissed');
    });
  });

  describe('New Task', () => {
    it('is a button with a visible label', async () => {
      await setUp();

      expect(screen.getByRole('button', { name: en.nav.newTask })).toBeTruthy();
    });

    it('says that it was pressed', async () => {
      const { user, newTask, navigated } = await setUp();

      await user.click(screen.getByRole('button', { name: en.nav.newTask }));

      expect(newTask).toHaveBeenCalledOnce();
      expect(navigated).not.toHaveBeenCalled();
    });
  });

  it('follows the language of the app', async () => {
    const { fixture } = await setUp();

    await switchTestLanguage('ar');
    await fixture.whenStable();

    expect(screen.getByRole('navigation', { name: ar.nav.label })).toBeTruthy();
    for (const name of [
      ar.nav.dashboard,
      ar.nav.tasks,
      ar.nav.analytics,
      ar.nav.team,
      ar.nav.settings,
    ]) {
      expect(screen.getByRole('link', { name }), name).toBeTruthy();
    }
    expect(screen.getByRole('button', { name: ar.nav.calendar })).toBeTruthy();
    expect(screen.getByRole('button', { name: ar.nav.newTask })).toBeTruthy();
  });
});
