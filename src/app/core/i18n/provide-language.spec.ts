import { Directionality } from '@angular/cdk/bidi';
import { ApplicationInitStatus } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TranslocoService } from '@jsverse/transloco';

import ar from '../../../../public/i18n/ar.json';
import { provideTestTransloco } from '../../../testing/transloco';
import { LANGUAGE_STORAGE_KEY } from './language.service';
import { provideLanguage } from './provide-language';

describe('provideLanguage', () => {
  const root = document.documentElement;

  beforeEach(() => {
    localStorage.clear();
    root.lang = 'en';
    root.removeAttribute('dir');
  });

  afterEach(() => {
    localStorage.clear();
    root.lang = 'en';
    root.removeAttribute('dir');
  });

  async function start(): Promise<void> {
    TestBed.configureTestingModule({ providers: [provideTestTransloco(), provideLanguage()] });
    await TestBed.inject(ApplicationInitStatus).donePromise;
  }

  it('starts the app in English, left to right, when nothing was saved', async () => {
    await start();

    expect(TestBed.inject(TranslocoService).getActiveLang()).toBe('en');
    expect(root.lang).toBe('en');
    expect(root.dir).toBe('ltr');
  });

  it('starts the app in the saved language before anything renders', async () => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'ar');

    await start();

    const transloco = TestBed.inject(TranslocoService);
    expect(transloco.getActiveLang()).toBe('ar');
    expect(transloco.translate('nav.tasks')).toBe(ar.nav.tasks);
    expect(root.lang).toBe('ar');
    expect(root.dir).toBe('rtl');
    expect(TestBed.inject(Directionality).value).toBe('rtl');
  });
});
