import {
  EnvironmentProviders,
  inject,
  makeEnvironmentProviders,
  provideAppInitializer,
} from '@angular/core';

import { LanguageService } from './language.service';

/**
 * Starts the app in the language the user chose last time (English at first), with its
 * translations loaded and `<html lang dir>` set before anything renders.
 *
 * Register it after `provideTransloco()` and the HTTP providers: it loads the translation file
 * through them.
 */
export function provideLanguage(): EnvironmentProviders {
  return makeEnvironmentProviders([provideAppInitializer(() => inject(LanguageService).restore())]);
}
