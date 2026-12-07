import analyticsAr from '../../../../public/i18n/analytics/ar.json';
import analyticsEn from '../../../../public/i18n/analytics/en.json';
import rootAr from '../../../../public/i18n/ar.json';
import rootEn from '../../../../public/i18n/en.json';
import { AppErrorKind } from '@core/http/app-error';
import {
  categoriesOf,
  flatten,
  formsOf,
  placeholders,
  pluralBases,
  TranslationTree,
  withoutPlurals,
} from '@testing/translation-tree';
import { PRIORITY_ORDER, STATUS_ORDER } from './domain/task-counts';

describe('analytics translations', () => {
  const flat = {
    en: flatten(analyticsEn as TranslationTree),
    ar: flatten(analyticsAr as TranslationTree),
  };

  it('has the same keys in English and Arabic', () => {
    expect(withoutPlurals(flat.ar)).toEqual(withoutPlurals(flat.en));
    expect(pluralBases(flat.ar)).toEqual(pluralBases(flat.en));
  });

  it.each(['en', 'ar'] as const)('has no empty %s text', (lang) => {
    const empty = Object.entries(flat[lang]).filter(([, text]) => text.trim() === '');

    expect(empty).toEqual([]);
  });

  it('titles the page with the name of its item in the navigation, in both languages', () => {
    // The page keeps its heading in its own scope, so that it does not wait for the root file.
    expect(analyticsEn.heading).toBe(rootEn.nav.analytics);
    expect(analyticsAr.heading).toBe(rootAr.nav.analytics);
  });

  it('counts the tasks of the summary cards with a message per plural form', () => {
    expect(pluralBases(flat.en)).toEqual(['summary.open', 'summary.waiting']);
  });

  it.each(['en', 'ar'] as const)(
    'gives every counted message all the plural categories %s needs',
    (lang) => {
      const needed = categoriesOf(lang);

      for (const base of pluralBases(flat[lang])) {
        expect(formsOf(flat[lang], base), base).toEqual(needed);
      }
    },
  );

  it('interpolates the same values in both languages', () => {
    // Counted messages are left out: Arabic writes "one task" and "two tasks" without the number.
    for (const key of withoutPlurals(flat.en)) {
      expect(placeholders(flat.ar[key]), key).toEqual(placeholders(flat.en[key]));
    }
  });

  it('uses the same values in the "other" form of a counted message in both languages', () => {
    for (const base of pluralBases(flat.en)) {
      expect(placeholders(flat.ar[`${base}.other`]), base).toEqual(
        placeholders(flat.en[`${base}.other`]),
      );
    }
  });

  it.each(['en', 'ar'] as const)('names every status and priority in %s', (lang) => {
    for (const status of STATUS_ORDER) {
      expect(flat[lang][`status.${status}`], `status.${status}`).toBeTruthy();
    }
    for (const priority of PRIORITY_ORDER) {
      expect(flat[lang][`priority.${priority}`], `priority.${priority}`).toBeTruthy();
    }
  });

  it.each(['en', 'ar'] as const)('explains every kind of HTTP failure in %s', (lang) => {
    const kinds: Record<AppErrorKind, true> = {
      network: true,
      bad_request: true,
      unauthorized: true,
      forbidden: true,
      not_found: true,
      conflict: true,
      server: true,
      unknown: true,
    };

    for (const kind of Object.keys(kinds)) {
      expect(flat[lang][`errors.${kind}`], `errors.${kind}`).toBeTruthy();
    }
  });
});
