import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { TranslocoHttpLoader } from './transloco-http-loader';

describe('TranslocoHttpLoader', () => {
  let loader: TranslocoHttpLoader;
  let backend: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    loader = TestBed.inject(TranslocoHttpLoader);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  it.each(['en', 'ar'])(
    'fetches the %s file from a relative URL, so a sub-path deployment keeps working',
    (lang) => {
      let translation: unknown;
      loader.getTranslation(lang).subscribe((value) => (translation = value));

      const request = backend.expectOne(`i18n/${lang}.json`);
      request.flush({ nav: { tasks: 'Tasks' } });

      expect(request.request.method).toBe('GET');
      expect(translation).toEqual({ nav: { tasks: 'Tasks' } });
    },
  );
});
