import { HttpResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { render, screen, waitFor, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { InMemoryDbService } from 'angular-in-memory-web-api';

import ar from '../../../../public/i18n/ar.json';
import en from '../../../../public/i18n/en.json';
import { provideMaterialTesting } from '@testing/material';
import { UI_TEST_TIMEOUT_MS } from '@testing/timeouts';
import { provideTestTransloco } from '@testing/transloco';
import { CacheEntry, HTTP_CACHE } from '@core/http/cache.interceptor';
import { LANGUAGE_STORAGE_KEY, LanguageService } from '@core/i18n/language.service';
import { DemoData } from '@core/state/demo-data';
import { DemoDataService } from '@mock-backend/demo-data.service';
import { InMemoryDataService, MockDb } from '@mock-backend/in-memory-data.service';
import { createSeedTasks } from '@mock-backend/seed-data';
import { provideMaterialDefaults } from '@core/theme/provide-material-defaults';
import { Settings } from './settings';

describe('Settings', { timeout: UI_TEST_TIMEOUT_MS }, () => {
  const root = document.documentElement;
  let db: MockDb;

  async function setUp({ demoBackend = true } = {}) {
    const backend = new InMemoryDataService();
    db = backend.createDb();
    const view = await render(Settings, {
      providers: [
        provideTestTransloco(),
        provideMaterialTesting(),
        provideMaterialDefaults(),
        { provide: InMemoryDbService, useValue: backend },
        demoBackend ? [{ provide: DemoData, useExisting: DemoDataService }] : [],
      ],
    });
    return { ...view, user: userEvent.setup() };
  }

  /** The only select of the page. Its name changes with the language, so it is found by role. */
  function languageSelect(): HTMLElement {
    return screen.getByRole('combobox');
  }

  beforeEach(() => localStorage.clear());

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    root.lang = 'en';
    root.removeAttribute('dir');
  });

  it('is a page with the language and the demo data as its two sections', async () => {
    await setUp();

    expect(screen.getByRole('heading', { level: 1, name: en.nav.settings })).toBeTruthy();
    expect(
      screen.getByRole('heading', { level: 2, name: en.settings.language.title }),
    ).toBeTruthy();
    expect(
      screen.getByRole('heading', { level: 2, name: en.settings.demoData.title }),
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: en.settings.demoData.reset })).toBeTruthy();
  });

  it('leaves the demo data out when there is no demo backend to reset', async () => {
    await setUp({ demoBackend: false });

    expect(screen.queryByRole('heading', { name: en.settings.demoData.title })).toBeNull();
    expect(screen.queryByRole('button', { name: en.settings.demoData.reset })).toBeNull();
  });

  describe('language', () => {
    it('shows the active language', async () => {
      await setUp();

      expect(await within(languageSelect()).findByText('English')).toBeTruthy();
    });

    it('names the select after its label', async () => {
      await setUp();

      expect(
        screen.getByRole('combobox', { name: new RegExp(en.settings.language.label) }),
      ).toBeTruthy();
    });

    it('offers both languages by their own names, each marked with its language for screen readers', async () => {
      const { user } = await setUp();

      await user.click(languageSelect());

      const english = await screen.findByRole('option', { name: 'English' });
      const arabic = screen.getByRole('option', { name: 'العربية' });
      expect(english.getAttribute('lang')).toBe('en');
      expect(arabic.getAttribute('lang')).toBe('ar');
    });

    it('switches the whole interface to Arabic, right to left, and remembers it', async () => {
      const { user } = await setUp();

      await user.click(languageSelect());
      await user.click(await screen.findByRole('option', { name: 'العربية' }));

      expect(await screen.findByRole('heading', { level: 1, name: ar.nav.settings })).toBeTruthy();
      expect(
        screen.getByRole('heading', { level: 2, name: ar.settings.demoData.title }),
      ).toBeTruthy();
      expect(root.lang).toBe('ar');
      expect(root.dir).toBe('rtl');
      expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('ar');
      expect(await within(languageSelect()).findByText('العربية')).toBeTruthy();
    });

    it('says so, and still shows the language that is active, when the switch fails', async () => {
      vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      vi.spyOn(LanguageService.prototype, 'use').mockRejectedValue(new Error('offline'));
      const { user } = await setUp();

      await user.click(languageSelect());
      await user.click(await screen.findByRole('option', { name: 'العربية' }));

      expect(await screen.findByText(en.settings.language.failed)).toBeTruthy();
      await waitFor(() => expect(within(languageSelect()).getByText('English')).toBeTruthy());
      expect(root.dir).not.toBe('rtl');
    });
  });

  describe('reset demo data', () => {
    const cached: CacheEntry = { response: new HttpResponse({ body: [] }), expiresAt: Infinity };

    /** Changes the data the way a user would, so that a reset has something to undo. */
    function changeData(): void {
      db.tasks.splice(0, 2);
      TestBed.inject(HTTP_CACHE).set('api/tasks', cached);
    }

    async function clickReset(user: ReturnType<typeof userEvent.setup>): Promise<void> {
      await user.click(screen.getByRole('button', { name: en.settings.demoData.reset }));
    }

    it('asks before it does anything, naming what will be lost', async () => {
      const { user } = await setUp();

      await clickReset(user);

      const dialog = await screen.findByRole('alertdialog', {
        name: en.settings.demoData.confirmTitle,
      });
      expect(within(dialog).getByText(en.settings.demoData.confirmMessage)).toBeTruthy();
      expect(within(dialog).getByRole('button', { name: en.common.cancel })).toBeTruthy();
      expect(
        within(dialog).getByRole('button', { name: en.settings.demoData.confirm }),
      ).toBeTruthy();
    });

    it('changes nothing when the user cancels', async () => {
      const { user } = await setUp();
      changeData();
      const tasksBefore = structuredClone(db.tasks);

      await clickReset(user);
      await user.click(await screen.findByRole('button', { name: en.common.cancel }));

      await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
      expect(db.tasks).toEqual(tasksBefore);
      expect(TestBed.inject(HTTP_CACHE).has('api/tasks')).toBe(true);
      expect(TestBed.inject(DemoDataService).version()).toBe(0);
      expect(screen.queryByText(en.settings.demoData.done)).toBeNull();
    });

    it('restores the seeded tasks, empties the cache and says so when the user confirms', async () => {
      const { user } = await setUp();
      changeData();

      await clickReset(user);
      await user.click(await screen.findByRole('button', { name: en.settings.demoData.confirm }));

      expect(await screen.findByText(en.settings.demoData.done)).toBeTruthy();
      expect(db.tasks).toEqual(createSeedTasks());
      expect(TestBed.inject(HTTP_CACHE).size).toBe(0);
      expect(TestBed.inject(DemoDataService).version()).toBe(1);
    });

    it('announces the result politely, without interrupting a screen reader', async () => {
      const { user } = await setUp();

      await clickReset(user);
      await user.click(await screen.findByRole('button', { name: en.settings.demoData.confirm }));

      // Material announces the text from a live region that it fills a moment after opening.
      const liveRegion = await waitFor(() => {
        const region = document.querySelector('.mat-mdc-snack-bar-label [aria-live]');
        expect(region).not.toBeNull();
        return region as Element;
      });
      expect(liveRegion.getAttribute('aria-live')).toBe('polite');
      await waitFor(() => expect(liveRegion.textContent).toContain(en.settings.demoData.done));
    });
  });
});
