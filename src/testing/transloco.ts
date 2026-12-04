import { EnvironmentProviders } from '@angular/core';
import { provideTransloco, Translation, TranslocoLoader } from '@jsverse/transloco';
import { Observable, of, throwError } from 'rxjs';

import ar from '../../public/i18n/ar.json';
import en from '../../public/i18n/en.json';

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
    config: { availableLangs: ['en', 'ar'], defaultLang: 'en', prodMode: true },
    loader: InMemoryLoader,
  });
}
