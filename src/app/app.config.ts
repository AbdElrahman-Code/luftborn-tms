import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, isDevMode, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideTransloco } from '@jsverse/transloco';

import { routes } from './app.routes';
import { cacheInterceptor } from '@core/http/cache.interceptor';
import { errorInterceptor } from '@core/http/error.interceptor';
import { retryInterceptor } from '@core/http/retry.interceptor';
import { DEFAULT_LANGUAGE, LANGUAGES } from '@core/i18n/language.service';
import { provideLanguage } from '@core/i18n/provide-language';
import { TranslocoHttpLoader } from '@core/i18n/transloco-http-loader';
import { provideMaterialDefaults } from '@core/theme/provide-material-defaults';
import { provideTasks } from '@features/tasks/provide-tasks';
import { provideMockApi } from '@mock-backend/provide-mock-api';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    // Outermost first: errors are mapped last, after the retries below gave up; a cache hit
    // short-circuits everything inside it; retry sits next to the backend so it sees the raw error.
    provideHttpClient(
      withFetch(),
      withInterceptors([errorInterceptor, cacheInterceptor, retryInterceptor]),
    ),
    // Order matters: the mock API replaces HttpBackend and the last provider for a token wins, so
    // it has to come after provideHttpClient().
    provideMockApi(),
    // The tasks feature's adapter and its implementations of core's ports (activity feed, the
    // shell's "New Task", reacting to a demo reset). The shell itself imports no feature.
    provideTasks(),
    provideMaterialDefaults(),
    provideTransloco({
      config: {
        availableLangs: LANGUAGES.map((language) => language.code),
        defaultLang: DEFAULT_LANGUAGE,
        reRenderOnLangChange: true,
        prodMode: !isDevMode(),
      },
      loader: TranslocoHttpLoader,
    }),
    // After Transloco and the HTTP providers: it loads the saved language's file through them and
    // keeps <html lang dir> and Material's Directionality in step with the active language.
    provideLanguage(),
  ],
};
