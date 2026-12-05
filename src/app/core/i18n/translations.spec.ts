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

describe('translation files', () => {
  const english = flatten(en);
  const arabic = flatten(ar);

  it('have the same keys in both languages, so no label falls back to its key', () => {
    expect([...arabic.keys()].sort()).toEqual([...english.keys()].sort());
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
    for (const [key, text] of english) {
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
