import { pluralKey } from './plural-key';

describe('pluralKey', () => {
  const category = (count: number, lang: string): string =>
    pluralKey('base', count, lang).replace('base.', '');

  it('appends the plural category of the language to the base key', () => {
    expect(pluralKey('team.open', 1, 'en')).toBe('team.open.one');
    expect(pluralKey('team.open', 5, 'en')).toBe('team.open.other');
  });

  it.each([
    [0, 'other'],
    [1, 'one'],
    [2, 'other'],
    [11, 'other'],
    [100, 'other'],
  ])('knows the English category of %i (%s)', (count, expected) => {
    expect(category(count, 'en')).toBe(expected);
  });

  it.each([
    [0, 'zero'],
    [1, 'one'],
    [2, 'two'],
    [3, 'few'],
    [10, 'few'],
    [11, 'many'],
    [99, 'many'],
    [100, 'other'],
    [102, 'other'],
  ])('knows the Arabic category of %i (%s)', (count, expected) => {
    expect(category(count, 'ar')).toBe(expected);
  });

  it('gives the same answer when asked again for a language it has already seen', () => {
    expect(pluralKey('base', 2, 'ar')).toBe('base.two');
    expect(pluralKey('base', 2, 'ar')).toBe('base.two');
    expect(pluralKey('base', 2, 'en')).toBe('base.other');
  });
});
