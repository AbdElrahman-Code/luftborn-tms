import type { Statistic, TaskStats } from '@features/tasks';
import type { EmojiIconName } from '@shared/ui/icon/icons';
import type { StatKind, StatTone } from '@shared/ui/stat-card/stat-card';

/** What one stat card shows, before translation and number formatting. */
export interface StatCardModel {
  readonly kind: StatKind;
  readonly icon: EmojiIconName;
  /** Transloco key of the label. */
  readonly labelKey: string;
  readonly value: number;
  /**
   * The change line. When the API's label is one the app translates, `changeKey` is its Transloco
   * key and `changeValue` the signed amount it takes ("+12"); otherwise `changeKey` is null and
   * `changeText` is the API's own words.
   */
  readonly changeKey: string | null;
  readonly changeValue: string;
  readonly changeText: string;
  readonly tone: StatTone;
}

/** The API labels the app translates (`statistics.json`'s `changeLabel`, compared lower-case). */
const CHANGE_LABEL_KEYS: Readonly<Record<string, string>> = {
  'this week': 'dashboard.stats.change.thisWeek',
  today: 'dashboard.stats.change.today',
  'same as yesterday': 'dashboard.stats.change.sameAsYesterday',
};

/** Figma's four cards, in order: which number each shows and which API statistic gives its change. */
const CARDS: readonly {
  readonly kind: StatKind;
  readonly stat: keyof TaskStats;
  readonly statisticId: string;
  readonly icon: EmojiIconName;
}[] = [
  { kind: 'total', stat: 'total', statisticId: 'stat-001', icon: 'dashboard' },
  { kind: 'completed', stat: 'completed', statisticId: 'stat-002', icon: 'done' },
  { kind: 'in-progress', stat: 'inProgress', statisticId: 'stat-003', icon: 'inProgress' },
  { kind: 'overdue', stat: 'overdue', statisticId: 'stat-004', icon: 'warning' },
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
  return CARDS.map(({ kind, stat, statisticId, icon }) => {
    const statistic = statistics.find((item) => item.id === statisticId);
    return {
      kind,
      icon,
      labelKey: `dashboard.stats.${stat}`,
      value: stats[stat],
      ...changeLine(statistic),
      tone: statistic ? TONES[statistic.changeType] : 'neutral',
    };
  });
}

function changeLine(
  statistic: Statistic | undefined,
): Pick<StatCardModel, 'changeKey' | 'changeValue' | 'changeText'> {
  if (!statistic) {
    return { changeKey: null, changeValue: '', changeText: '' };
  }
  const { change, changeLabel, changeType } = statistic;
  const neutral = changeType === 'neutral';
  return {
    changeKey: CHANGE_LABEL_KEYS[changeLabel.trim().toLowerCase()] ?? null,
    changeValue: neutral ? '' : change,
    changeText: neutral ? changeLabel : `${change} ${changeLabel}`,
  };
}
