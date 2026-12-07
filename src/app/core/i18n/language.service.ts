import { Directionality } from '@angular/cdk/bidi';
import { computed, DOCUMENT, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslocoService } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';

import { logger } from '@core/logging/logger';
import { injectOpenSnackBar } from '@shared/ui/snack-bar/open-snack-bar';

export type LanguageCode = 'en' | 'ar';
export type TextDirection = 'ltr' | 'rtl';

export interface Language {
  readonly code: LanguageCode;
  readonly dir: TextDirection;
  /** The language's name in that language. It is shown as it is, whichever language is active. */
  readonly nativeName: string;
}

/** The languages of the app. `public/i18n/<code>.json` holds the strings of each one. */
export const LANGUAGES: readonly Language[] = [
  { code: 'en', dir: 'ltr', nativeName: 'English' },
  { code: 'ar', dir: 'rtl', nativeName: 'العربية' },
];

export const DEFAULT_LANGUAGE: LanguageCode = 'en';

/** localStorage key holding the language the user chose. */
export const LANGUAGE_STORAGE_KEY = 'tms.lang';

export function isLanguageCode(value: unknown): value is LanguageCode {
  return LANGUAGES.some((language) => language.code === value);
}

function languageOf(code: LanguageCode): Language {
  return LANGUAGES.find((language) => language.code === code) ?? LANGUAGES[0];
}

function toLanguageCode(value: string): LanguageCode {
  return isLanguageCode(value) ? value : DEFAULT_LANGUAGE;
}

/**
 * The language of the interface, kept in step in four places:
 *
 * - Transloco's active language, which decides the strings;
 * - `<html lang>` and `<html dir>`, which decide the font, the screen reader voice and the
 *   direction of the page (DESIGN 8.9);
 * - Angular CDK's root {@link Directionality}, which Material reads for everything it renders
 *   outside the component tree (menus, dialogs, snackbars, tooltips) and for the sidenav margins.
 *   Nothing updates it by itself: it reads `<html dir>` once, when it is first created;
 * - localStorage, so that the choice survives a reload.
 *
 * The first three follow Transloco, so they stay right even when something else switches the
 * language through `TranslocoService.setActiveLang`.
 */
@Injectable({ providedIn: 'root' })
export class LanguageService {
  private readonly transloco = inject(TranslocoService);
  private readonly document = inject(DOCUMENT);
  private readonly directionality = inject(Directionality);
  private readonly openSnackBar = injectOpenSnackBar();

  private readonly active = signal<LanguageCode>(toLanguageCode(this.transloco.getActiveLang()));

  /** Counts the choices made, so that a slow translation file cannot overrule a newer choice. */
  private latestChoice = 0;

  readonly languages = LANGUAGES;

  /** The active language. */
  readonly current = this.active.asReadonly();

  /** The reading direction of the active language. */
  readonly dir = computed(() => languageOf(this.active()).dir);

  constructor() {
    // Emits the active language right away, so the document is in step from the start.
    this.transloco.langChanges$.pipe(takeUntilDestroyed()).subscribe((lang) => {
      const code = toLanguageCode(lang);
      this.active.set(code);
      this.syncDocument(languageOf(code));
    });
  }

  /**
   * Switches the interface to `code` and remembers the choice.
   *
   * The translation file is loaded before the switch, so the screen changes language in one step
   * instead of showing empty labels while the file is on its way. When the file cannot be loaded
   * the promise rejects and nothing changes. When another choice is made before this one has
   * loaded, this one is dropped quietly.
   */
  async use(code: LanguageCode): Promise<void> {
    if (await this.activate(code)) {
      this.save(code);
    }
  }

  /**
   * The user's own switch, from the header or from settings: like {@link use}, but a failure is
   * told to the user in a snackbar (and logged) instead of rejecting.
   *
   * @returns whether the language changed; `false` lets a caller put its control back.
   */
  async switchTo(code: LanguageCode): Promise<boolean> {
    try {
      await this.use(code);
      return true;
    } catch (error) {
      logger.warn(`[i18n] could not switch to "${code}"`, error);
      await this.openSnackBar(this.transloco.translate('settings.language.failed'));
      return false;
    }
  }

  /**
   * Applies the language the user chose earlier, or the default one, and waits for its
   * translations. It runs as an app initializer, so the first render already has its labels and
   * the right `<html lang dir>`.
   *
   * It never rejects: without the translations the labels fall back to their keys, which is ugly
   * but usable, while a failed initializer would leave the user with a blank page.
   */
  async restore(): Promise<void> {
    const code = this.readSaved() ?? DEFAULT_LANGUAGE;
    try {
      await this.activate(code);
    } catch (error) {
      logger.warn(`[i18n] could not load "${code}", staying on "${this.active()}"`, error);
    }
  }

  /** Resolves to `false` when a newer choice was made while the translations were loading. */
  private async activate(code: LanguageCode): Promise<boolean> {
    const choice = ++this.latestChoice;
    await firstValueFrom(this.transloco.load(code));
    if (choice !== this.latestChoice) {
      return false;
    }
    this.transloco.setActiveLang(code);
    return true;
  }

  private syncDocument({ code, dir }: Language): void {
    const root = this.document.documentElement;
    root.lang = code;
    root.dir = dir;

    if (this.directionality.value !== dir) {
      this.directionality.valueSignal.set(dir);
      this.directionality.change.emit(dir);
    }
  }

  private readSaved(): LanguageCode | undefined {
    try {
      const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
      return isLanguageCode(saved) ? saved : undefined;
    } catch (error) {
      logger.warn('[i18n] could not read the saved language', error);
      return undefined;
    }
  }

  /** Best effort: a blocked or full localStorage must not stop the language from changing. */
  private save(code: LanguageCode): void {
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, code);
    } catch (error) {
      logger.warn('[i18n] could not save the language', error);
    }
  }
}
