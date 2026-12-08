import type { Statistic, TaskStats } from '@features/tasks';
import { buildStatCards } from './stat-cards';

const STATS: TaskStats = { total: 15, completed: 5, inProgress: 4, overdue: 3 };

function statistic(id: string, overrides: Partial<Statistic> = {}): Statistic {
  return {
    id,
    title: id,
    icon: '',
    value: 0,
    change: '+1',
    changeLabel: 'today',
    changeType: 'positive',
    color: '#000000',
    ...overrides,
  };
}

describe('buildStatCards', () => {
  it('gives Figma’s four cards in order, with their icons and the counted numbers', () => {
    const cards = buildStatCards(STATS, []);

    expect(cards.map(({ kind, icon, labelKey, value }) => [kind, icon, labelKey, value])).toEqual([
      ['total', 'dashboard', 'dashboard.stats.total', 15],
      ['completed', 'done', 'dashboard.stats.completed', 5],
      ['in-progress', 'inProgress', 'dashboard.stats.inProgress', 4],
      ['overdue', 'warning', 'dashboard.stats.overdue', 3],
    ]);
  });

  it('takes only the change line from the API, matched by id', () => {
    const cards = buildStatCards(STATS, [
      statistic('stat-004', { change: '+3', changeLabel: 'today', changeType: 'negative' }),
      statistic('stat-001', { change: '+12', changeLabel: 'this week', value: 999 }),
    ]);

    expect(cards[0]).toMatchObject({
      value: 15,
      changeKey: 'dashboard.stats.change.thisWeek',
      changeValue: '+12',
      changeText: '+12 this week',
      tone: 'positive',
    });
    expect(cards[3]).toMatchObject({
      changeKey: 'dashboard.stats.change.today',
      changeValue: '+3',
      tone: 'negative',
    });
  });

  it('reads a change of nothing as its label alone', () => {
    const cards = buildStatCards(STATS, [
      statistic('stat-003', {
        change: '0',
        changeLabel: 'Same as yesterday',
        changeType: 'neutral',
      }),
    ]);

    expect(cards[2]).toMatchObject({
      changeKey: 'dashboard.stats.change.sameAsYesterday',
      changeValue: '',
      changeText: 'Same as yesterday',
      tone: 'neutral',
    });
  });

  it('keeps the API words when the app has no translation for the label', () => {
    const cards = buildStatCards(STATS, [
      statistic('stat-001', { change: '+5', changeLabel: 'this sprint' }),
    ]);

    expect(cards[0]).toMatchObject({ changeKey: null, changeText: '+5 this sprint' });
  });

  it('leaves the change line empty and neutral when the API has no statistic for a card', () => {
    const cards = buildStatCards(STATS, []);

    expect(
      cards.every(
        ({ changeKey, changeText, tone }) =>
          changeKey === null && changeText === '' && tone === 'neutral',
      ),
    ).toBe(true);
  });
});
