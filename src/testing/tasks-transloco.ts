import { EnvironmentProviders } from '@angular/core';
import { provideTransloco, Translation, TranslocoLoader } from '@jsverse/transloco';
import { Observable, of, throwError } from 'rxjs';

import ar from '../../public/i18n/ar.json';
import en from '../../public/i18n/en.json';
import tasksAr from '../../public/i18n/tasks/ar.json';
import tasksEn from '../../public/i18n/tasks/en.json';

/**
 * Transloco asks the loader for `<lang>` for the root file and for `<scope>/<lang>` for a scope,
 * which is also how the HTTP loader maps them onto `i18n/<lang>.json` and `i18n/<scope>/<lang>.json`.
 */
const TRANSLATIONS: Record<string, Translation> = {
  en,
  ar,
  'tasks/en': tasksEn,
  'tasks/ar': tasksAr,
};

/** Serves the real files of `public/i18n`, scopes included, from memory. */
class InMemoryScopedLoader implements TranslocoLoader {
  getTranslation(lang: string): Observable<Translation> {
    const translation = TRANSLATIONS[lang];
    return translation
      ? of(translation)
      : throwError(() => new Error(`No test translations for "${lang}"`));
  }
}

/**
 * Transloco for tests of the tasks feature: the root file and the `tasks` scope, in English and
 * Arabic, served from memory so a test needs no HTTP. Components load the scope themselves
 * (`provideTranslocoScope('tasks')`), exactly as in the app.
 */
export function provideTasksTestTransloco(defaultLang = 'en'): EnvironmentProviders[] {
  return provideTransloco({
    // `reRenderOnLangChange` is on in app.config.ts too: a language switch re-renders what is shown.
    config: {
      availableLangs: ['en', 'ar'],
      defaultLang,
      reRenderOnLangChange: true,
      prodMode: true,
    },
    loader: InMemoryScopedLoader,
  });
}
