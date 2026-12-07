import { filterMembers, normalizeText } from './filter-members';

/** What the filter reads of a member: the name. */
const named = (id: string, name: string) => ({ id, name });

const JOHN = named('user-001', 'John Doe');
const SARAH = named('user-002', 'Sarah Smith');
const MIKE = named('user-003', 'Mike Johnson');
const MEMBERS = [JOHN, SARAH, MIKE];

describe('filterMembers', () => {
  it('keeps everybody when there is nothing to search for', () => {
    expect(filterMembers(MEMBERS, '')).toEqual(MEMBERS);
  });

  it('keeps everybody when the search is only spaces', () => {
    expect(filterMembers(MEMBERS, '   ')).toEqual(MEMBERS);
  });

  it('keeps the people whose name contains the search', () => {
    expect(filterMembers(MEMBERS, 'sarah')).toEqual([SARAH]);
  });

  it('finds the search anywhere in the name, as part of a word', () => {
    expect(filterMembers(MEMBERS, 'joh')).toEqual([JOHN, MIKE]);
  });

  it('ignores the case of the search and of the name', () => {
    expect(filterMembers(MEMBERS, 'SMITH')).toEqual([SARAH]);
    expect(filterMembers([named('1', 'JOHN DOE')], 'john')).toHaveLength(1);
  });

  it('ignores the spaces around the search', () => {
    expect(filterMembers(MEMBERS, '  mike ')).toEqual([MIKE]);
  });

  it('wants every word of the search, in any order', () => {
    expect(filterMembers(MEMBERS, 'doe john')).toEqual([JOHN]);
    expect(filterMembers(MEMBERS, 'john smith')).toEqual([]);
  });

  it('keeps the order of the members', () => {
    expect(filterMembers([MIKE, SARAH, JOHN], 'joh')).toEqual([MIKE, JOHN]);
  });

  it('is empty when nobody matches', () => {
    expect(filterMembers(MEMBERS, 'zzz')).toEqual([]);
  });

  it('finds a name written with accents by the search without them, and the other way round', () => {
    const members = [named('1', 'José García'), named('2', 'Renee Smith')];

    expect(filterMembers(members, 'jose garcia')).toEqual([members[0]]);
    expect(filterMembers(members, 'René')).toEqual([members[1]]);
  });

  it('finds an Arabic name by the search typed without its hamza or its short vowels', () => {
    const ahmad = named('1', 'أحمد عَلي');

    expect(filterMembers([ahmad, JOHN], 'احمد')).toEqual([ahmad]);
    expect(filterMembers([ahmad, JOHN], 'علي')).toEqual([ahmad]);
  });

  it('does not change the list it was given', () => {
    const members = [MIKE, SARAH, JOHN];

    filterMembers(members, 'joh');

    expect(members).toEqual([MIKE, SARAH, JOHN]);
  });
});

describe('normalizeText', () => {
  it('lower-cases', () => {
    expect(normalizeText('MiKe')).toBe('mike');
  });

  it('drops the accents', () => {
    expect(normalizeText('Zoë Núñez')).toBe('zoe nunez');
  });

  it('drops the short vowels of Arabic and folds the hamza', () => {
    expect(normalizeText('أَحْمَد')).toBe('احمد');
  });
});
