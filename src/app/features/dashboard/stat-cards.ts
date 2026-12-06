import type { Statistic, TaskStats } from '@features/tasks';
import { EMOJI } from '@shared/ui/icon/emoji';
import type { StatKind, StatTone } from './ui/stat-card/stat-card';

/** What one stat card shows, before translation and number formatting. */
export interface StatCardModel {
  readonly kind: StatKind;
  readonly glyph: string;
  /** Transloco key of the label. */
  readonly labelKey: string;
  readonly value: number;
  readonly change: string;
  readonly tone: StatTone;
}

/** Figma's four cards, in order: which number each shows and which API statistic gives its change. */
const CARDS: readonly {
  readonly kind: StatKind;
  readonly stat: keyof TaskStats;
  readonly statisticId: string;
  readonly glyph: string;
}[] = [
  { kind: 'total', stat: 'total', statisticId: 'stat-001', glyph: EMOJI.dashboard },
  { kind: 'completed', stat: 'completed', statisticId: 'stat-002', glyph: EMOJI.done },
  { kind: 'in-progress', stat: 'inProgress', statisticId: 'stat-003', glyph: EMOJI.inProgress },
  { kind: 'overdue', stat: 'overdue', statisticId: 'stat-004', glyph: EMOJI.warning },
];

const TONES: Record<Statistic['changeType'], StatTone> = {
  positive: 'positive',
  negative: 'negative',
  neutral: 'neutral',
};

/**
 * The dashboard's four cards (PLAN decision 4): the numbers are counted from the tasks, because the
 * API's `statistics.json` contradicts the task list; only the change line ("+12 this week") comes
 * from the API. A change of nothing reads as its label alone ("Same as yesterday").
 */
export function buildStatCards(
  stats: TaskStats,
  statistics: readonly Statistic[],
): readonly StatCardModel[] {
  return CARDS.map(({ kind, stat, statisticId, glyph }) => {
    const statistic = statistics.find((item) => item.id === statisticId);
    return {
      kind,
      glyph,
      labelKey: `dashboard.stats.${stat}`,
      value: stats[stat],
      change: statistic ? changeText(statistic) : '',
      tone: statistic ? TONES[statistic.changeType] : 'neutral',
    };
  });
}

function changeText({ change, changeLabel, changeType }: Statistic): string {
  return changeType === 'neutral' ? changeLabel : `${change} ${changeLabel}`;
}
