import ar from '../../../../public/i18n/ar.json';
import en from '../../../../public/i18n/en.json';

/** `{ nav: { tasks: 'Tasks' } }` becomes `{ 'nav.tasks': 'Tasks' }`. */
function flatten(node: unknown, prefix = ''): Map<string, string> {
  const entries = new Map<string, string>();
  for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'string') {
      entries.set(path, value);
    } else {
      flatten(value, path).forEach((text, nested) => entries.set(nested, text));
    }
  }
  return entries;
}

/** The names of the `{{ placeholders }}` in a text, in sorted order. */
function placeholders(text: string): string[] {
  return [...text.matchAll(/{{\s*(\w+)\s*}}/g)].map(([, name]) => name).sort();
}

const PLURAL_CATEGORIES = new Set(['zero', 'one', 'two', 'few', 'many', 'other']);

const isPluralKey = (key: string): boolean =>
  PLURAL_CATEGORIES.has(key.slice(key.lastIndexOf('.') + 1));

/** Keys whose children are plural categories, e.g. `header.unread`. */
function pluralBases(texts: Map<string, string>): string[] {
  return [
    ...new Set(
      [...texts.keys()].filter(isPluralKey).map((key) => key.slice(0, key.lastIndexOf('.'))),
    ),
  ].sort();
}

describe('translation files', () => {
  const english = flatten(en);
  const arabic = flatten(ar);
  const withoutPlurals = (texts: Map<string, string>): string[] =>
    [...texts.keys()].filter((key) => !isPluralKey(key)).sort();

  it('have the same keys in both languages, so no label falls back to its key', () => {
    expect(withoutPlurals(arabic)).toEqual(withoutPlurals(english));
    expect(pluralBases(arabic)).toEqual(pluralBases(english));
  });

  it.each([
    ['en', english],
    ['ar', arabic],
  ] as const)('give every counted message the plural categories %s needs', (lang, texts) => {
    const needed = [...new Intl.PluralRules(lang).resolvedOptions().pluralCategories].sort();
    for (const base of pluralBases(texts)) {
      const present = [...texts.keys()]
        .filter((key) => key.startsWith(`${base}.`))
        .map((key) => key.slice(base.length + 1))
        .sort();
      expect(present, base).toEqual(needed);
    }
  });

  it('have no empty text', () => {
    for (const [file, texts] of [
      ['en', english],
      ['ar', arabic],
    ] as const) {
      for (const [key, text] of texts) {
        expect(text.trim(), `${file}: ${key}`).not.toBe('');
      }
    }
  });

  it('use the same {{ placeholders }} in both languages', () => {
    // Counted messages are left out: Arabic writes "one" and "two" as words, without the number.
    for (const [key, text] of english) {
      if (isPluralKey(key)) {
        continue;
      }
      expect(placeholders(arabic.get(key) ?? ''), key).toEqual(placeholders(text));
    }
  });

  it('are written in Arabic script in the Arabic file, not copied from English', () => {
    const arabicLetters = /[؀-ۿ]/;
    for (const [key, text] of arabic) {
      expect(arabicLetters.test(text), key).toBe(true);
    }
  });
});
