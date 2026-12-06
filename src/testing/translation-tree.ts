/**
 * Helpers for the specs that compare a scope's English and Arabic files: they flatten a
 * translation file to the dotted keys Transloco looks things up by, and read the plural
 * categories, the placeholders and the counted messages out of it.
 */

export interface TranslationTree {
  [key: string]: string | TranslationTree;
}

/** The CLDR plural categories; a counted message has one child per category its language uses. */
export const PLURAL_CATEGORIES = new Set(['zero', 'one', 'two', 'few', 'many', 'other']);

/** `{ a: { b: 'x' } }` becomes `{ 'a.b': 'x' }`. */
export function flatten(tree: TranslationTree, prefix = ''): Record<string, string> {
  return Object.entries(tree).reduce<Record<string, string>>((flat, [key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return typeof value === 'string'
      ? { ...flat, [path]: value }
      : { ...flat, ...flatten(value, path) };
  }, {});
}

/** The names between `{{` and `}}`, sorted: `Hi {{ name }}, {{n}}` gives `['n', 'name']`. */
export const placeholders = (text: string): string[] =>
  [...text.matchAll(/{{\s*(\w+)\s*}}/g)].map((match) => match[1]).sort();

/** Keys whose children are plural categories, e.g. `summary.open`. */
export function pluralBases(flat: Record<string, string>): string[] {
  const bases = new Set<string>();
  for (const key of Object.keys(flat)) {
    const dot = key.lastIndexOf('.');
    if (dot !== -1 && PLURAL_CATEGORIES.has(key.slice(dot + 1))) {
      bases.add(key.slice(0, dot));
    }
  }
  return [...bases].sort();
}

/** Every key that is not one form of a counted message, sorted. */
export const withoutPlurals = (flat: Record<string, string>): string[] =>
  Object.keys(flat)
    .filter((key) => !PLURAL_CATEGORIES.has(key.slice(key.lastIndexOf('.') + 1)))
    .sort();

/** The plural categories `lang` uses: two in English, six in Arabic. */
export const categoriesOf = (lang: string): string[] =>
  Intl.PluralRules.supportedLocalesOf(lang).length > 0
    ? [...new Intl.PluralRules(lang).resolvedOptions().pluralCategories].sort()
    : [];

/** The categories a counted message `base` actually spells out, sorted. */
export const formsOf = (flat: Record<string, string>, base: string): string[] =>
  Object.keys(flat)
    .filter((key) => key.startsWith(`${base}.`))
    .map((key) => key.slice(base.length + 1))
    .sort();
