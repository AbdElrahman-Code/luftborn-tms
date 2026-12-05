import ar from '../../../../public/i18n/tasks/ar.json';
import en from '../../../../public/i18n/tasks/en.json';
import { AppErrorKind } from '../../core/http/app-error';
import { dueLabel } from './domain/due-label';
import { TASK_PRIORITIES, TASK_STATUSES } from './domain/task';

interface Tree {
  [key: string]: string | Tree;
}

const PLURAL_CATEGORIES = new Set(['zero', 'one', 'two', 'few', 'many', 'other']);

/** `{ a: { b: 'x' } }` becomes `{ 'a.b': 'x' }`, the shape Transloco looks keys up in. */
function flatten(tree: Tree, prefix = ''): Record<string, string> {
  return Object.entries(tree).reduce<Record<string, string>>((flat, [key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return typeof value === 'string'
      ? { ...flat, [path]: value }
      : { ...flat, ...flatten(value, path) };
  }, {});
}

const placeholders = (text: string): string[] =>
  [...text.matchAll(/{{\s*(\w+)\s*}}/g)].map((match) => match[1]).sort();

/** Keys whose children are plural categories, e.g. `due.overdue`. */
function pluralBases(flat: Record<string, string>): string[] {
  const bases = new Set<string>();
  for (const key of Object.keys(flat)) {
    const dot = key.lastIndexOf('.');
    if (dot !== -1 && PLURAL_CATEGORIES.has(key.slice(dot + 1))) {
      bases.add(key.slice(0, dot));
    }
  }
  return [...bases].sort();
}

const categoriesOf = (lang: string): string[] =>
  Intl.PluralRules.supportedLocalesOf(lang).length > 0
    ? [...new Intl.PluralRules(lang).resolvedOptions().pluralCategories].sort()
    : [];

describe('tasks translations', () => {
  const flat = { en: flatten(en as Tree), ar: flatten(ar as Tree) };
  const withoutPlurals = (translations: Record<string, string>): string[] =>
    Object.keys(translations)
      .filter((key) => !PLURAL_CATEGORIES.has(key.slice(key.lastIndexOf('.') + 1)))
      .sort();

  it('has the same keys in English and Arabic', () => {
    expect(withoutPlurals(flat.ar)).toEqual(withoutPlurals(flat.en));
    expect(pluralBases(flat.ar)).toEqual(pluralBases(flat.en));
  });

  it.each(['en', 'ar'] as const)('has no empty %s text', (lang) => {
    const empty = Object.entries(flat[lang]).filter(([, text]) => text.trim() === '');

    expect(empty).toEqual([]);
  });

  it.each(['en', 'ar'] as const)(
    'gives every counted message all the plural categories %s needs',
    (lang) => {
      const needed = categoriesOf(lang);

      for (const base of pluralBases(flat[lang])) {
        const present = Object.keys(flat[lang])
          .filter((key) => key.startsWith(`${base}.`))
          .map((key) => key.slice(base.length + 1))
          .sort();

        expect(present, base).toEqual(needed);
      }
    },
  );

  it('interpolates the same values in both languages', () => {
    // Counted messages are left out: Arabic writes "a day" and "two days" without the number.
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

  it('names every status and priority', () => {
    for (const lang of ['en', 'ar'] as const) {
      for (const status of TASK_STATUSES) {
        expect(flat[lang][`status.${status}`], `${lang} status.${status}`).toBeTruthy();
      }
      for (const priority of TASK_PRIORITIES) {
        expect(flat[lang][`priority.${priority}`], `${lang} priority.${priority}`).toBeTruthy();
      }
    }
  });

  it('explains every kind of HTTP failure', () => {
    const kinds: AppErrorKind[] = [
      'network',
      'bad_request',
      'unauthorized',
      'forbidden',
      'not_found',
      'conflict',
      'server',
      'unknown',
    ];

    for (const lang of ['en', 'ar'] as const) {
      for (const kind of kinds) {
        expect(flat[lang][`errors.${kind}`], `${lang} errors.${kind}`).toBeTruthy();
      }
    }
  });

  describe('covers every key a due label can ask for', () => {
    const today = new Date(2026, 11, 4, 12);
    const isoDaysAgo = (days: number): string => new Date(2026, 11, 4 - days, 12).toISOString();
    const dayOffset = (days: number): string => {
      const date = new Date(2026, 11, 4 + days);
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${date.getFullYear()}-${month}-${day}`;
    };

    it.each(['en', 'ar'] as const)('in %s', (lang) => {
      const keys = new Set<string>();
      for (let days = 0; days <= 120; days += 1) {
        const open = { status: 'todo', updatedAt: isoDaysAgo(0) } as const;
        const labels = [
          dueLabel({ ...open, dueDate: dayOffset(days) }, today, { lang, overdue: false }),
          dueLabel({ ...open, dueDate: dayOffset(-days) }, today, { lang, overdue: true }),
          dueLabel({ ...open, dueDate: dayOffset(-days) }, today, { lang, overdue: false }),
          dueLabel(
            { status: 'done', dueDate: dayOffset(0), completedAt: isoDaysAgo(days), updatedAt: '' },
            today,
            { lang },
          ),
        ];
        for (const label of labels) {
          if (label) {
            keys.add(label.key.replace(/^tasks\./, ''));
          }
        }
      }

      expect([...keys].filter((key) => flat[lang][key] === undefined)).toEqual([]);
    });
  });
});
