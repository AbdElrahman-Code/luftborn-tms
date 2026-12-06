import { XhrFactory } from '@angular/common';
import { HttpBackend } from '@angular/common/http';
import {
  EnvironmentProviders,
  importProvidersFrom,
  inject,
  Injector,
  makeEnvironmentProviders,
  runInInjectionContext,
} from '@angular/core';
import {
  HttpClientBackendService,
  HttpClientInMemoryWebApiModule,
  InMemoryBackendConfig,
  InMemoryBackendConfigArgs,
  InMemoryDbService,
} from 'angular-in-memory-web-api';

import { DemoData } from '@core/state/demo-data';
import { DemoDataService } from './demo-data.service';
import { InMemoryDataService, MOCK_API_CONFIG } from './in-memory-data.service';

/**
 * `HttpClientBackendService` creates its pass-through backend lazily, on the first request for a
 * URL it does not own (here `i18n/en.json`), with `new HttpXhrBackend(...)`. Since Angular 21 that
 * constructor calls `inject()`, and the lazy call runs outside any injection context, so it fails
 * with NG0203 and the request never reaches the network. Creating the backend inside the injector
 * the service was built in avoids that.
 */
class MockHttpBackend extends HttpClientBackendService {
  private readonly injector = inject(Injector);

  protected override createPassThruBackend() {
    return runInInjectionContext(this.injector, () => super.createPassThruBackend());
  }
}

/**
 * Serves `api/*` from memory (see {@link InMemoryDataService}) and lets every other URL, such as
 * the translation files, through to the network. It also binds the {@link DemoData} port, so the
 * settings page can offer "Reset demo data".
 *
 * Register it after `provideHttpClient()`: it replaces `HttpBackend`, and the last provider for a
 * token wins.
 *
 * @param overrides Changes to {@link MOCK_API_CONFIG}, for example `{ delay: 0 }` in tests.
 */
export function provideMockApi(
  overrides: Partial<InMemoryBackendConfigArgs> = {},
): EnvironmentProviders {
  return makeEnvironmentProviders([
    importProvidersFrom(
      HttpClientInMemoryWebApiModule.forRoot(InMemoryDataService, {
        ...MOCK_API_CONFIG,
        ...overrides,
      }),
    ),
    // After the module, so that this HttpBackend replaces the module's own.
    {
      provide: HttpBackend,
      useFactory: () =>
        new MockHttpBackend(
          inject(InMemoryDbService),
          inject(InMemoryBackendConfig),
          inject(XhrFactory),
        ),
    },
    { provide: DemoData, useExisting: DemoDataService },
  ]);
}
