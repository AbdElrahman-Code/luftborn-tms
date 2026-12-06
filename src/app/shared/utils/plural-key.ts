const rulesByLang = new Map<string, Intl.PluralRules>();

/**
 * Picks the translation key for a counted message from the language's CLDR plural category.
 *
 * Transloco has no plural syntax without an extra plugin, so a counted message is stored as one
 * key per category (`one` and `other` in English; `zero`, `one`, `two`, `few`, `many` and `other`
 * in Arabic) and this helper selects the right one.
 *
 * @example pluralKey('team.open', 1, 'en') // 'team.open.one'
 * @example pluralKey('team.open', 2, 'ar') // 'team.open.two'
 */
export function pluralKey(base: string, count: number, lang: string): string {
  let rules = rulesByLang.get(lang);
  if (!rules) {
    rules = new Intl.PluralRules(lang);
    rulesByLang.set(lang, rules);
  }
  return `${base}.${rules.select(count)}`;
}
