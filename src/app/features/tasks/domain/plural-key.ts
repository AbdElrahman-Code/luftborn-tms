const rulesByLang = new Map<string, Intl.PluralRules>();

/**
 * Picks the translation key for a counted message from the language's CLDR plural category.
 *
 * Transloco has no plural syntax without an extra plugin, so counted messages are stored as one
 * key per category (`one`, `other` in English; `zero`, `one`, `two`, `few`, `many`, `other` in
 * Arabic) and this helper selects the right one.
 *
 * @example pluralKey('tasks.due.overdue', 2, 'en') // 'tasks.due.overdue.other'
 * @example pluralKey('tasks.due.overdue', 2, 'ar') // 'tasks.due.overdue.two'
 */
export function pluralKey(base: string, count: number, lang: string): string {
  let rules = rulesByLang.get(lang);
  if (!rules) {
    rules = new Intl.PluralRules(lang);
    rulesByLang.set(lang, rules);
  }
  return `${base}.${rules.select(count)}`;
}
