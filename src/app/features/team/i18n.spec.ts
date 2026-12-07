import rootAr from '../../../../public/i18n/ar.json';
import rootEn from '../../../../public/i18n/en.json';
import teamAr from '../../../../public/i18n/team/ar.json';
import teamEn from '../../../../public/i18n/team/en.json';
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

describe('team translations', () => {
  const flat = {
    en: flatten(teamEn as TranslationTree),
    ar: flatten(teamAr as TranslationTree),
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
    expect(teamEn.heading).toBe(rootEn.nav.team);
    expect(teamAr.heading).toBe(rootAr.nav.team);
  });

  it('counts the members shown, and the people with open tasks, with a message per plural form', () => {
    expect(pluralBases(flat.en)).toEqual(['panel.summary', 'summary.withOpen']);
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
    // Counted messages are left out: Arabic writes "one member" and "two members" without the number.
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

  it.each(['en', 'ar'] as const)('names every count of a member in %s', (lang) => {
    for (const count of ['todo', 'inProgress', 'done', 'overdue']) {
      expect(flat[lang][`card.counts.${count}`], `card.counts.${count}`).toBeTruthy();
    }
  });

  it.each(['en', 'ar'] as const)(
    'writes the counts of a member as labels with no number, which the card draws before them, in %s',
    (lang) => {
      for (const count of ['todo', 'inProgress', 'done', 'overdue']) {
        expect(placeholders(flat[lang][`card.counts.${count}`]), `card.counts.${count}`).toEqual(
          [],
        );
      }
    },
  );

  it.each(['en', 'ar'] as const)(
    'names the label of the summary and each of its four cards in %s',
    (lang) => {
      for (const name of ['label', 'members', 'open', 'completed', 'overdue']) {
        expect(flat[lang][`summary.${name}`], `summary.${name}`).toBeTruthy();
      }
    },
  );

  it.each(['en', 'ar'] as const)(
    'gives the change line under each card of the summary the number it shows in %s',
    (lang) => {
      expect(placeholders(flat[lang]['summary.inProgress'])).toEqual(['count']);
      expect(placeholders(flat[lang]['summary.completionRate'])).toEqual(['rate']);
      expect(placeholders(flat[lang]['summary.overdueShare'])).toEqual(['share']);
    },
  );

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
