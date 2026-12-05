import { EnvironmentProviders } from '@angular/core';
import { provideTransloco, Translation, TranslocoLoader } from '@jsverse/transloco';
import { Observable, of, throwError } from 'rxjs';

import ar from '../../public/i18n/ar.json';
import en from '../../public/i18n/en.json';
import { DEFAULT_LANGUAGE, LANGUAGES } from '../app/core/i18n/language.service';

const TRANSLATIONS: Record<string, Translation> = { en, ar };

/** Serves the real `public/i18n` files from memory, so a test needs no HTTP. */
class InMemoryLoader implements TranslocoLoader {
  getTranslation(lang: string): Observable<Translation> {
    const translation = TRANSLATIONS[lang];
    return translation
      ? of(translation)
      : throwError(() => new Error(`No test translations for "${lang}"`));
  }
}

/** Transloco set up like `app.config.ts`, except that the translations come from memory. */
export function provideTestTransloco(): EnvironmentProviders[] {
  return provideTransloco({
    config: {
      availableLangs: LANGUAGES.map((language) => language.code),
      defaultLang: DEFAULT_LANGUAGE,
      // Like the app: a label has to follow the language when it is switched at run time.
      reRenderOnLangChange: true,
      prodMode: true,
    },
    loader: InMemoryLoader,
  });
}
