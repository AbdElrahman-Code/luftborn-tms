import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import {
  ApplicationConfig,
  importProvidersFrom,
  isDevMode,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideTransloco } from '@jsverse/transloco';
import { HttpClientInMemoryWebApiModule } from 'angular-in-memory-web-api';

import { routes } from './app.routes';
import { cacheInterceptor } from './core/http/cache.interceptor';
import { errorInterceptor } from './core/http/error.interceptor';
import { retryInterceptor } from './core/http/retry.interceptor';
import { TranslocoHttpLoader } from './core/i18n/transloco-http-loader';
import { InMemoryDataService, MOCK_API_CONFIG } from './core/mock-api/in-memory-data.service';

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
    // Order matters: the module replaces HttpBackend and the last provider for a token wins, so
    // it has to come after provideHttpClient().
    importProvidersFrom(
      HttpClientInMemoryWebApiModule.forRoot(InMemoryDataService, MOCK_API_CONFIG),
    ),
    provideTransloco({
      config: {
        availableLangs: ['en', 'ar'],
        defaultLang: 'en',
        reRenderOnLangChange: true,
        prodMode: !isDevMode(),
      },
      loader: TranslocoHttpLoader,
    }),
    // TODO(i18n): keep <html lang> and <html dir> in sync with the active language
    // (en -> ltr, ar -> rtl) by subscribing to TranslocoService.langChanges$.
  ],
};
