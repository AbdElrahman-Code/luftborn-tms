import { pluralKey } from './plural-key';

describe('pluralKey', () => {
  const category = (count: number, lang: string): string =>
    pluralKey('base', count, lang).replace('base.', '');

  it('appends the CLDR plural category to the base key', () => {
    expect(pluralKey('tasks.due.overdue', 1, 'en')).toBe('tasks.due.overdue.one');
    expect(pluralKey('tasks.due.overdue', 2, 'en')).toBe('tasks.due.overdue.other');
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

  it('answers the same on repeated calls, with the rules cached per language', () => {
    expect(pluralKey('x', 2, 'ar')).toBe('x.two');
    expect(pluralKey('x', 2, 'ar')).toBe('x.two');
    expect(pluralKey('x', 2, 'en')).toBe('x.other');
  });
});
