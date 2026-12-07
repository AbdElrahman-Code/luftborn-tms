import { Directionality } from '@angular/cdk/bidi';
import { TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { TranslocoService } from '@jsverse/transloco';
import { Observable, of, Subject, throwError } from 'rxjs';

import ar from '../../../../public/i18n/ar.json';
import en from '../../../../public/i18n/en.json';
import { provideMaterialTesting } from '@testing/material';
import { provideTestTransloco } from '@testing/transloco';
import {
  DEFAULT_LANGUAGE,
  isLanguageCode,
  LANGUAGE_STORAGE_KEY,
  LANGUAGES,
  LanguageService,
} from './language.service';

describe('LanguageService', () => {
  const root = document.documentElement;
  let service: LanguageService;
  let transloco: TranslocoService;
  let directionality: Directionality;

  function setUp(): void {
    TestBed.configureTestingModule({
      providers: [provideTestTransloco(), provideMaterialTesting()],
    });
    transloco = TestBed.inject(TranslocoService);
    directionality = TestBed.inject(Directionality);
    service = TestBed.inject(LanguageService);
  }

  beforeEach(() => {
    localStorage.clear();
    root.lang = 'en';
    root.removeAttribute('dir');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    root.lang = 'en';
    root.removeAttribute('dir');
  });

  describe('at the start', () => {
    it('is English, left to right, and says so on <html>', () => {
      setUp();

      expect(service.current()).toBe('en');
      expect(service.dir()).toBe('ltr');
      expect(root.lang).toBe('en');
      expect(root.dir).toBe('ltr');
      expect(directionality.value).toBe('ltr');
    });

    it('offers English and Arabic, each named in its own language', () => {
      setUp();

      expect(service.languages.map(({ code, nativeName }) => [code, nativeName])).toEqual([
        ['en', 'English'],
        ['ar', 'العربية'],
      ]);
    });
  });

  describe('use', () => {
    it('switches Transloco, <html lang>, <html dir> and Material’s directionality to Arabic', async () => {
      setUp();
      const changes: string[] = [];
      directionality.change.subscribe((dir) => changes.push(dir));

      await service.use('ar');

      expect(transloco.getActiveLang()).toBe('ar');
      expect(service.current()).toBe('ar');
      expect(service.dir()).toBe('rtl');
      expect(root.lang).toBe('ar');
      expect(root.dir).toBe('rtl');
      expect(directionality.value).toBe('rtl');
      expect(directionality.valueSignal()).toBe('rtl');
      expect(changes).toEqual(['rtl']);
    });

    it('turns everything back when the language returns to English', async () => {
      setUp();
      await service.use('ar');
      const changes: string[] = [];
      directionality.change.subscribe((dir) => changes.push(dir));

      await service.use('en');

      expect(service.current()).toBe('en');
      expect(root.lang).toBe('en');
      expect(root.dir).toBe('ltr');
      expect(directionality.value).toBe('ltr');
      expect(changes).toEqual(['ltr']);
    });

    it('does not announce a direction change when the direction stays the same', async () => {
      setUp();
      const changes: string[] = [];
      directionality.change.subscribe((dir) => changes.push(dir));

      await service.use('en');

      expect(changes).toEqual([]);
    });

    it('remembers the choice in localStorage', async () => {
      setUp();

      await service.use('ar');

      expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('ar');
      expect(LANGUAGE_STORAGE_KEY).toBe('tms.lang');
    });

    it('loads the translations before it switches, so no label is ever empty', async () => {
      setUp();
      const arabicFile = new Subject<typeof ar>();
      vi.spyOn(transloco, 'load').mockReturnValue(arabicFile as Observable<typeof ar>);

      const switching = service.use('ar');

      expect(transloco.getActiveLang()).toBe('en');
      expect(root.dir).toBe('ltr');

      arabicFile.next(ar);
      await switching;

      expect(transloco.getActiveLang()).toBe('ar');
      expect(root.dir).toBe('rtl');
    });

    it('lets the newest choice win when an older file arrives late', async () => {
      setUp();
      const arabicFile = new Subject<typeof ar>();
      vi.spyOn(transloco, 'load').mockImplementation(
        (lang) => (lang === 'ar' ? arabicFile : of(en)) as Observable<typeof en>,
      );

      const lateChoice = service.use('ar');
      await service.use('en');
      arabicFile.next(ar);
      await lateChoice;

      expect(service.current()).toBe('en');
      expect(root.dir).toBe('ltr');
      expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('en');
    });

    it('rejects and changes nothing when the file cannot be loaded', async () => {
      setUp();
      vi.spyOn(transloco, 'load').mockReturnValue(throwError(() => new Error('offline')));

      await expect(service.use('ar')).rejects.toThrowError('offline');

      expect(service.current()).toBe('en');
      expect(root.dir).toBe('ltr');
      expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBeNull();
    });

    it('still switches when localStorage refuses to save', async () => {
      setUp();
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new Error('quota exceeded');
      });
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

      await service.use('ar');

      expect(service.current()).toBe('ar');
      expect(root.dir).toBe('rtl');
      expect(warn).toHaveBeenCalledWith('[i18n] could not save the language', expect.any(Error));
    });
  });

  describe('switchTo', () => {
    it('switches and resolves to true', async () => {
      setUp();

      await expect(service.switchTo('ar')).resolves.toBe(true);

      expect(service.current()).toBe('ar');
      expect(document.querySelector('mat-snack-bar-container')).toBeNull();
    });

    it('tells the user in a snackbar, logs why, and resolves to false when it fails', async () => {
      setUp();
      await service.use('en');
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      vi.spyOn(transloco, 'load').mockReturnValue(throwError(() => new Error('offline')));

      await expect(service.switchTo('ar')).resolves.toBe(false);

      expect(service.current()).toBe('en');
      expect(document.querySelector('mat-snack-bar-container')?.textContent).toContain(
        en.settings.language.failed,
      );
      expect(warn).toHaveBeenCalledWith('[i18n] could not switch to "ar"', expect.any(Error));
      TestBed.inject(MatSnackBar).dismiss();
    });
  });

  describe('when something else switches the language', () => {
    it('follows Transloco, so <html> and the directionality never disagree with the strings', async () => {
      setUp();
      await new Promise<void>((resolve) => transloco.load('ar').subscribe(() => resolve()));

      transloco.setActiveLang('ar');

      expect(service.current()).toBe('ar');
      expect(root.lang).toBe('ar');
      expect(root.dir).toBe('rtl');
      expect(directionality.value).toBe('rtl');
    });

    it('treats a language it does not know as the default one', () => {
      setUp();

      transloco.setActiveLang('fr');

      expect(service.current()).toBe(DEFAULT_LANGUAGE);
      expect(root.dir).toBe('ltr');
    });
  });

  describe('restore', () => {
    it('starts in English, with its translations loaded, when nothing was saved', async () => {
      setUp();
      const load = vi.spyOn(transloco, 'load');

      await service.restore();

      expect(load).toHaveBeenCalledWith('en');
      expect(service.current()).toBe('en');
      expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBeNull();
    });

    it('starts in the saved language, right to left for Arabic', async () => {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, 'ar');
      setUp();

      await service.restore();

      expect(transloco.getActiveLang()).toBe('ar');
      expect(root.lang).toBe('ar');
      expect(root.dir).toBe('rtl');
      expect(directionality.value).toBe('rtl');
      expect(transloco.translate('nav.tasks')).toBe(ar.nav.tasks);
    });

    it('ignores a saved value that is not a language of the app', async () => {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, 'klingon');
      setUp();

      await service.restore();

      expect(service.current()).toBe('en');
    });

    it('starts in English when localStorage cannot be read', async () => {
      setUp();
      vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
        throw new Error('blocked');
      });
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

      await service.restore();

      expect(service.current()).toBe('en');
      expect(warn).toHaveBeenCalledWith(
        '[i18n] could not read the saved language',
        expect.any(Error),
      );
    });

    it('never rejects, so a missing translation file cannot stop the app from starting', async () => {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, 'ar');
      setUp();
      vi.spyOn(transloco, 'load').mockReturnValue(throwError(() => new Error('offline')));
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

      await expect(service.restore()).resolves.toBeUndefined();

      expect(service.current()).toBe('en');
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('"ar"'), expect.any(Error));
    });
  });
});

describe('isLanguageCode', () => {
  it.each(LANGUAGES.map((language) => language.code))('accepts %s', (code) => {
    expect(isLanguageCode(code)).toBe(true);
  });

  it.each(['', 'EN', 'fr', null, undefined, 1])('refuses %j', (value) => {
    expect(isLanguageCode(value)).toBe(false);
  });
});
