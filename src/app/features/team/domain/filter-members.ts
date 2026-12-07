/**
 * Lower-cases `value` and strips diacritics, so "José" matches "jose" and Arabic text matches with
 * or without its short-vowel marks. Decomposing to NFD turns every accented letter into the base
 * letter plus combining marks (Unicode category M), which the regex then drops. Arabic letters that
 * carry a hamza decompose the same way, so أ إ آ fold to ا: a search for "احمد" finds "أحمد", which
 * is how people type it.
 */
export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .toLowerCase();
}

/**
 * The members whose name matches `query`, in their original order.
 *
 * The match is case- and diacritic-insensitive and looks anywhere in the name. A query of several
 * words matches when every word occurs in the name, in any order, so "doe john" finds "John Doe".
 * A query of nothing but spaces keeps everybody.
 */
export function filterMembers<Member extends { readonly name: string }>(
  members: readonly Member[],
  query: string,
): Member[] {
  const words = normalizeText(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return [...members];
  }
  return members.filter((member) => {
    const name = normalizeText(member.name);
    return words.every((word) => name.includes(word));
  });
}
