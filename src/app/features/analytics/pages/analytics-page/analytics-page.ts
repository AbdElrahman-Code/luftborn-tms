import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import {
  provideTranslocoScope,
  translateObjectSignal,
  Translation,
  TranslocoPipe,
} from '@jsverse/transloco';

import { AppError } from '@core/http/app-error';
import { StatCard } from '@shared/ui/stat-card/stat-card';
import type { StatKind, StatTone } from '@shared/ui/stat-card/stat-card';
import { TaskStore } from '@features/tasks';
import { BarChart } from '@shared/ui/bar-chart/bar-chart';
import type { ChartDatum } from '@shared/ui/chart/chart-datum';
import { DonutChart } from '@shared/ui/donut-chart/donut-chart';
import { EmptyState } from '@shared/ui/empty-state/empty-state';
import { ErrorBanner } from '@shared/ui/error-banner/error-banner';
import type { EmojiIconName } from '@shared/ui/icon/icons';
import { Panel } from '@shared/ui/panel/panel';
import { injectActiveLang } from '@shared/utils/active-lang';
import { NOW } from '@shared/utils/clock';
import { pluralKey } from '@shared/kernel/plural-key';
import { completedPerDay } from '../../domain/completed-per-day';
import {
  countByPriority,
  countByStatus,
  PRIORITY_ORDER,
  PriorityKey,
  STATUS_ORDER,
  StatusKey,
} from '../../domain/task-counts';
import { summarize } from '../../domain/task-summary';
import { ChartSkeleton } from '../../ui/chart-skeleton/chart-skeleton';

/** How many days the daily chart looks back, today included. */
const DAILY_CHART_DAYS = 7;

/** The statuses in the colours of the board's cards: blue, orange and green. */
const STATUS_COLORS: Readonly<Record<StatusKey, string>> = {
  todo: 'var(--tms-color-primary)',
  in_progress: 'var(--tms-color-orange-strong)',
  done: 'var(--tms-color-success)',
};

/** The priorities in the colours of their badges. */
const PRIORITY_COLORS: Readonly<Record<PriorityKey, string>> = {
  high: 'var(--tms-priority-high-fg)',
  medium: 'var(--tms-priority-medium-fg)',
  low: 'var(--tms-priority-low-fg)',
};

/** A column of the daily chart counts tasks that got done, so it takes the colour of Done. */
const DAILY_COLOR = 'var(--tms-color-success)';

/** What one card of the summary row says, before translation. */
interface SummaryCard {
  readonly kind: StatKind;
  readonly icon: EmojiIconName;
  /** Translation key of the label, scope included. */
  readonly labelKey: string;
  /** The number, written in the digits of the language on screen. */
  readonly value: string;
  /** Translation key and values of the line under the number. */
  readonly changeKey: string;
  readonly changeParams: Readonly<Record<string, string>>;
  readonly tone: StatTone;
}

const nameOf = (names: Translation, key: string): string => {
  const name: unknown = names[key];
  return typeof name === 'string' ? name : '';
};

/**
 * The analytics (route `/analytics`): the dashboard's row of stat cards, then the tasks by status
 * as a doughnut, by priority as bars, and the tasks finished on each of the last seven days as
 * columns, each in a panel like the board's columns.
 *
 * Everything is counted from every task the store holds, so the charts do not follow the filters of
 * the board and the list. The numbers are computed by the pure functions of `domain/`; this page
 * only chooses colours, words and layout. A chart is drawn once it scrolls into view, and until
 * then, and while the tasks load, a grey block of its shape stands in its place. A failed load is an
 * alert with "Try again", and no tasks at all say so instead of drawing empty charts.
 */
@Component({
  selector: 'app-analytics-page',
  imports: [
    BarChart,
    ChartSkeleton,
    DonutChart,
    EmptyState,
    ErrorBanner,
    Panel,
    StatCard,
    TranslocoPipe,
  ],
  providers: [provideTranslocoScope('analytics')],
  templateUrl: './analytics-page.html',
  styleUrl: './analytics-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AnalyticsPage {
  protected readonly store = inject(TaskStore);
  protected readonly lang = injectActiveLang();
  private readonly now = inject(NOW);

  private readonly numbers = computed(() => new Intl.NumberFormat(this.lang()));
  private readonly percents = computed(
    () => new Intl.NumberFormat(this.lang(), { style: 'percent', maximumFractionDigits: 0 }),
  );

  // The charts are given their labels as text, so the names they carry are translated here. They
  // follow the language and the scope loading, like the pipe does.
  private readonly statusNames = translateObjectSignal('status');
  private readonly priorityNames = translateObjectSignal('priority');

  private readonly statusCounts = computed(() => countByStatus(this.store.tasks()));
  private readonly priorityCounts = computed(() => countByPriority(this.store.tasks()));
  private readonly summary = computed(() =>
    summarize(this.statusCounts(), this.store.overdueIds().size),
  );
  private readonly daily = computed(() =>
    completedPerDay(this.store.tasks(), this.now(), DAILY_CHART_DAYS),
  );

  protected readonly cards = computed<readonly SummaryCard[]>(() => {
    const summary = this.summary();
    const numbers = this.numbers();
    const percents = this.percents();
    const lang = this.lang();

    const cards: readonly SummaryCard[] = [
      {
        kind: 'total',
        icon: 'dashboard',
        labelKey: 'analytics.summary.total',
        value: numbers.format(summary.total),
        changeKey: pluralKey('analytics.summary.open', summary.open, lang),
        changeParams: { count: numbers.format(summary.open) },
        tone: 'neutral',
      },
      {
        kind: 'completed',
        icon: 'done',
        labelKey: 'analytics.summary.completed',
        value: numbers.format(summary.completed),
        changeKey: 'analytics.summary.completionRate',
        changeParams: { rate: percents.format(summary.completionRate) },
        tone: summary.completed > 0 ? 'positive' : 'neutral',
      },
      {
        kind: 'in-progress',
        icon: 'inProgress',
        labelKey: 'analytics.summary.inProgress',
        value: numbers.format(summary.inProgress),
        changeKey: pluralKey('analytics.summary.waiting', summary.todo, lang),
        changeParams: { count: numbers.format(summary.todo) },
        tone: 'neutral',
      },
      {
        kind: 'overdue',
        icon: 'warning',
        labelKey: 'analytics.summary.overdue',
        value: numbers.format(summary.overdue),
        changeKey: 'analytics.summary.overdueShare',
        changeParams: { share: percents.format(summary.overdueShare) },
        tone: summary.overdue > 0 ? 'negative' : 'neutral',
      },
    ];
    return cards;
  });

  protected readonly statusData = computed<readonly ChartDatum[]>(() => {
    const names = this.statusNames();
    const counts = this.statusCounts();
    return STATUS_ORDER.map((key) => ({
      label: nameOf(names, key),
      value: counts[key],
      color: STATUS_COLORS[key],
    }));
  });

  protected readonly priorityData = computed<readonly ChartDatum[]>(() => {
    const names = this.priorityNames();
    const counts = this.priorityCounts();
    return PRIORITY_ORDER.map((key) => ({
      label: nameOf(names, key),
      value: counts[key],
      color: PRIORITY_COLORS[key],
    }));
  });

  protected readonly dailyData = computed<readonly ChartDatum[]>(() => {
    const weekday = new Intl.DateTimeFormat(this.lang(), { weekday: 'short' });
    return this.daily().map(({ date, count }) => ({
      label: weekday.format(date),
      value: count,
      color: DAILY_COLOR,
    }));
  });

  /** The numbers in the badges of the panels' headings. */
  protected readonly totalCount = computed(() => this.numbers().format(this.summary().total));
  protected readonly finishedCount = computed(() =>
    this.numbers().format(this.daily().reduce((sum, day) => sum + day.count, 0)),
  );

  /** The length of the daily chart, in the digits of the language: "Last 7 days". */
  protected readonly daysText = computed(() => this.numbers().format(DAILY_CHART_DAYS));

  /** Translation key (scope included) of why loading failed; `undefined` while nothing is wrong. */
  protected readonly reasonKey = computed(() => {
    const error = this.store.error();
    return error
      ? `analytics.errors.${error instanceof AppError ? error.kind : 'unknown'}`
      : undefined;
  });

  /** Loaded, and there is nothing to chart. */
  protected readonly empty = computed(
    () => !this.store.loading() && this.store.tasks().length === 0,
  );
}
