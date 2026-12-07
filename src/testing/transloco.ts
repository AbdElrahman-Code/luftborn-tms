import { EnvironmentProviders } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  provideTransloco,
  Translation,
  TranslocoLoader,
  TranslocoService,
} from '@jsverse/transloco';
import { firstValueFrom, Observable, of, throwError } from 'rxjs';

import analyticsAr from '../../public/i18n/analytics/ar.json';
import analyticsEn from '../../public/i18n/analytics/en.json';
import ar from '../../public/i18n/ar.json';
import en from '../../public/i18n/en.json';
import tasksAr from '../../public/i18n/tasks/ar.json';
import tasksEn from '../../public/i18n/tasks/en.json';
import teamAr from '../../public/i18n/team/ar.json';
import teamEn from '../../public/i18n/team/en.json';
import { DEFAULT_LANGUAGE, LANGUAGES } from '@core/i18n/language.service';

/** The root files, and the scopes under the names Transloco asks for (`<scope>/<lang>`). */
const TRANSLATIONS: Record<string, Translation> = {
  en,
  ar,
  'analytics/en': analyticsEn,
  'analytics/ar': analyticsAr,
  'tasks/en': tasksEn,
  'tasks/ar': tasksAr,
  'team/en': teamEn,
  'team/ar': teamAr,
};

/**
 * Serves the real `public/i18n` files, scopes included, from memory, so a test needs no HTTP. A
 * test of the shell or the routes renders feature pages, which load their scope themselves.
 */
class InMemoryLoader implements TranslocoLoader {
  getTranslation(lang: string): Observable<Translation> {
    const translation = TRANSLATIONS[lang];
    return translation
      ? of(translation)
      : throwError(() => new Error(`No test translations for "${lang}"`));
  }
}

/**
 * Transloco set up like `app.config.ts`, except that the translations come from memory. Every
 * scope is served; components load theirs (`provideTranslocoScope(...)`) exactly as in the app.
 *
 * @param defaultLang the language active when the test starts, e.g. `'ar'` for a right-to-left test
 */
export function provideTestTransloco(
  defaultLang: string = DEFAULT_LANGUAGE,
): EnvironmentProviders[] {
  return provideTransloco({
    config: {
      availableLangs: LANGUAGES.map((language) => language.code),
      defaultLang,
      // Like the app: a label has to follow the language when it is switched at run time.
      reRenderOnLangChange: true,
      prodMode: true,
    },
    loader: InMemoryLoader,
  });
}

/** Switches the active language the way the app does: translations first, then the switch. */
export async function switchTestLanguage(lang: string): Promise<void> {
  const transloco = TestBed.inject(TranslocoService);
  await firstValueFrom(transloco.load(lang));
  transloco.setActiveLang(lang);
}
