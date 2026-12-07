import { pluralKey } from '@shared/kernel/plural-key';
import { daysBetween, parseDateOnly } from './date-only';
import { Task } from './task';
import { isOverdue } from './task-rules';

/** Which of the three meta-row flavours a label is; drives the icon and the overdue styling. */
export type DueLabelKind = 'overdue' | 'due' | 'completed';

/** A translatable sentence: the Transloco key (scope `tasks`) and the values it interpolates. */
export interface DueLabel {
  readonly kind: DueLabelKind;
  readonly key: string;
  readonly params: Readonly<Record<string, number | string>>;
}

/** The task fields a label is derived from. */
export type DueLabelTask = Pick<Task, 'status' | 'dueDate' | 'completedAt' | 'updatedAt'>;

/** Optional inputs of {@link dueLabel}. */
export interface DueLabelOptions {
  /** Active language, used for plural categories and the plain-date fallback. Defaults to `en`. */
  readonly lang?: string;
  /** Whether the task is overdue; decided by the `isOverdue` rule when omitted. */
  readonly overdue?: boolean;
}

const PREFIX = 'tasks.due';

/**
 * The text under a card's title, as a key plus params, because the card owns the translating.
 *
 * - A `done` task says when it was finished: today, yesterday, or N days ago. The completion
 *   instant is `completedAt`, falling back to `updatedAt` for rows that lack it.
 * - An overdue task (see `isOverdue`) says by how many days.
 * - Any other task says when it is due: today, tomorrow, in N days, or in 1 week (exactly 7 days).
 *   A past date that `isOverdue` does not flag, which only happens under a customised rule, is
 *   shown as a plain date instead of a misleading "due today".
 *
 * Counted messages come with the plural category in the key (`tasks.due.overdue.other`), so
 * Arabic can use its dual and few/many forms. Returns `undefined` when `dueDate` is unreadable.
 *
 * @param today The reference "now"; injectable so tests do not depend on the real clock.
 */
export function dueLabel(
  task: DueLabelTask,
  today: Date,
  { lang = 'en', overdue }: DueLabelOptions = {},
): DueLabel | undefined {
  if (task.status === 'done') {
    return completedLabel(task, today, lang);
  }

  const due = parseDateOnly(task.dueDate);
  if (!due) {
    return undefined;
  }

  if (overdue ?? isOverdue(task, today)) {
    const late = Math.max(1, daysBetween(due, today));
    return label('overdue', pluralKey(`${PREFIX}.overdue`, late, lang), { count: late });
  }

  const left = daysBetween(today, due);
  if (left < 0) {
    const date = new Intl.DateTimeFormat(lang, { dateStyle: 'medium' }).format(due);
    return label('due', `${PREFIX}.on`, { date });
  }
  if (left === 0) {
    return label('due', `${PREFIX}.today`);
  }
  if (left === 1) {
    return label('due', `${PREFIX}.tomorrow`);
  }
  if (left === 7) {
    return label('due', `${PREFIX}.inOneWeek`);
  }
  return label('due', pluralKey(`${PREFIX}.inDays`, left, lang), { count: left });
}

function completedLabel(task: DueLabelTask, today: Date, lang: string): DueLabel {
  const completed = parseTimestamp(task.completedAt || task.updatedAt);
  if (!completed) {
    return label('completed', `${PREFIX}.completed`);
  }
  const ago = daysBetween(completed, today);
  if (ago <= 0) {
    return label('completed', `${PREFIX}.completedToday`);
  }
  if (ago === 1) {
    return label('completed', `${PREFIX}.completedYesterday`);
  }
  return label('completed', pluralKey(`${PREFIX}.completedDaysAgo`, ago, lang), { count: ago });
}

function parseTimestamp(value: string | undefined): Date | undefined {
  if (!value) {
    return undefined;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function label(
  kind: DueLabelKind,
  key: string,
  params: Record<string, number | string> = {},
): DueLabel {
  return { kind, key, params };
}
