import {
  ComponentFixture,
  DeferBlockBehavior,
  DeferBlockState,
  TestBed,
} from '@angular/core/testing';

import analyticsAr from '../../../../../../public/i18n/analytics/ar.json';
import analyticsEn from '../../../../../../public/i18n/analytics/en.json';
import ar from '../../../../../../public/i18n/ar.json';
import en from '../../../../../../public/i18n/en.json';
import { AppError } from '@core/http/app-error';
import { TaskStore } from '@features/tasks';
import type { Task } from '@features/tasks';
import {
  FakeTaskGateway,
  injectFakeTaskGateway,
  provideFakeTaskGateway,
} from '@testing/fake-task-gateway';
import { provideNoMaterialAnimations } from '@testing/material-animations';
import { makeTask, USERS } from '@testing/task-fixtures';
import { provideTestTransloco, switchTestLanguage } from '@testing/transloco';
import { NOW } from '@shared/utils/clock';
import { AnalyticsPage } from './analytics-page';

/** Friday 4 December 2026, local noon. */
const TODAY = new Date(2026, 11, 4, 12, 0, 0);

/** Due so far ahead that the task is never overdue, so the overdue count does not depend on today. */
const NEVER_DUE = '2099-01-01';
const LONG_OVERDUE = '2020-01-01';

const finishedOn = (day: number, hour = 9): string => new Date(2026, 11, day, hour).toISOString();

/**
 * Six tasks. Two each To Do, In Progress and Done; three High, two Medium and one Low priority;
 * one overdue; one finished on the 4th and one on the 3rd.
 */
function sixTasks(): Task[] {
  return [
    makeTask({ id: 'task-1', status: 'todo', priority: 'high', dueDate: NEVER_DUE }),
    makeTask({ id: 'task-2', status: 'todo', priority: 'medium', dueDate: LONG_OVERDUE }),
    makeTask({ id: 'task-3', status: 'in_progress', priority: 'high', dueDate: NEVER_DUE }),
    makeTask({ id: 'task-4', status: 'in_progress', priority: 'low', dueDate: NEVER_DUE }),
    makeTask({
      id: 'task-5',
      status: 'done',
      priority: 'high',
      dueDate: NEVER_DUE,
      completedAt: finishedOn(4),
    }),
    makeTask({
      id: 'task-6',
      status: 'done',
      priority: 'medium',
      dueDate: NEVER_DUE,
      completedAt: finishedOn(3),
    }),
  ];
}

const networkError = new AppError({
  kind: 'network',
  status: 0,
  message: 'offline',
  url: 'api/tasks',
});

describe('AnalyticsPage', () => {
  let fixture: ComponentFixture<AnalyticsPage>;
  let gateway: FakeTaskGateway;
  let host: HTMLElement;

  function configure(): void {
    localStorage.clear();
    TestBed.configureTestingModule({
      // The page is imported, not only created, so that `compileComponents()` can load what its
      // `@defer` blocks use: the compiler leaves that metadata to resolve asynchronously.
      imports: [AnalyticsPage],
      // Charts load when they scroll into view; a test decides when, with `showCharts()`.
      deferBlockBehavior: DeferBlockBehavior.Manual,
      providers: [
        provideFakeTaskGateway(),
        provideTestTransloco(),
        provideNoMaterialAnimations(),
        { provide: NOW, useValue: () => TODAY },
      ],
    });
    gateway = injectFakeTaskGateway();
    gateway.tasks.succeed(sixTasks());
    gateway.users.succeed(USERS);
  }

  // Only the page's own scope is loaded, never the root file: the page needs nothing from it.
  beforeEach(() => configure());

  async function render(): Promise<void> {
    await TestBed.compileComponents();
    fixture = TestBed.createComponent(AnalyticsPage);
    host = fixture.nativeElement;
    await fixture.whenStable();
  }

  /** Scrolls every chart into view, as far as the page can tell. */
  async function showCharts(): Promise<void> {
    for (const block of await fixture.getDeferBlocks()) {
      await block.render(DeferBlockState.Complete);
    }
    await fixture.whenStable();
  }

  const text = (element: Element | null | undefined): string =>
    element?.textContent?.replace(/\s+/g, ' ').trim() ?? '';

  /** What each card of the summary row says. */
  const cards = (): {
    kind: string | null;
    label: string;
    value: string;
    change: string;
    tone: string | null | undefined;
  }[] =>
    Array.from(host.querySelectorAll('app-stat-card'), (card) => ({
      kind: card.getAttribute('data-kind'),
      label: text(card.querySelector('.label > span')),
      value: text(card.querySelector('.value')),
      change: text(card.querySelector('.change')),
      tone: card.querySelector('.change')?.getAttribute('data-tone'),
    }));

  const panel = (name: 'status' | 'priority' | 'daily'): HTMLElement =>
    host.querySelector<HTMLElement>(`app-panel.${name}`) as HTMLElement;

  const chartLabel = (name: 'status' | 'priority' | 'daily'): string =>
    panel(name).querySelector('[role="img"]')?.getAttribute('aria-label') ?? '';

  describe('the page', () => {
    it('has a heading for screen readers only, like the dashboard', async () => {
      await render();

      const heading = host.querySelector('h1');
      expect(text(heading)).toBe(en.nav.analytics);
      expect(heading?.classList.contains('tms-visually-hidden')).toBe(true);
    });
  });

  describe('the summary', () => {
    it('repeats the dashboard stat cards, in their order, from the tasks', async () => {
      await render();

      expect(cards().map(({ kind, label, value }) => [kind, label, value])).toEqual([
        ['total', 'Total Tasks', '6'],
        ['completed', 'Completed', '2'],
        ['in-progress', 'In Progress', '2'],
        ['overdue', 'Overdue', '1'],
      ]);
    });

    it('says under each number what it means next to the others', async () => {
      await render();

      expect(cards().map((card) => card.change)).toEqual([
        '4 open tasks',
        '33% completion rate',
        '2 tasks waiting to start',
        '25% of open tasks',
      ]);
    });

    it('colours good news green and bad news red, and nothing else', async () => {
      await render();

      expect(cards().map((card) => card.tone)).toEqual([
        'neutral',
        'positive',
        'neutral',
        'negative',
      ]);
    });

    it('has nothing to flag when nothing is done or overdue', async () => {
      gateway.tasks.succeed([makeTask({ id: 'task-1', status: 'todo', dueDate: NEVER_DUE })]);

      await render();

      expect(cards().map((card) => card.tone)).toEqual([
        'neutral',
        'neutral',
        'neutral',
        'neutral',
      ]);
    });

    it('is a labelled region', async () => {
      await render();

      expect(host.querySelector('.stats')?.getAttribute('aria-label')).toBe(
        analyticsEn.summary.label,
      );
    });
  });

  describe('the charts', () => {
    it('wait to scroll into view, with a skeleton where each will be', async () => {
      await render();

      expect(host.querySelectorAll('app-chart-skeleton')).toHaveLength(3);
      expect(host.querySelector('app-donut-chart')).toBeNull();
      expect(host.querySelector('app-bar-chart')).toBeNull();
    });

    it('put each in a panel with its title and the number of tasks it shows', async () => {
      await render();

      const panels = Array.from(host.querySelectorAll('app-panel'), (element) => ({
        title: text(element.querySelector('.title')),
        count: text(element.querySelector('.count')),
      }));
      expect(panels).toEqual([
        { title: analyticsEn.status.title, count: '6' },
        { title: analyticsEn.priority.title, count: '6' },
        { title: analyticsEn.daily.title, count: '2' },
      ]);
    });

    it('draw the tasks by status as a doughnut', async () => {
      await render();
      await showCharts();

      expect(chartLabel('status')).toBe(
        'Tasks by status: To Do 2 (33%), In Progress 2 (33%), and Done 2 (33%)',
      );
    });

    it('colour the statuses like the board: blue, orange and green', async () => {
      await render();
      await showCharts();

      const strokes = Array.from(panel('status').querySelectorAll('circle.segment'), (segment) =>
        segment.getAttribute('stroke'),
      );
      expect(strokes).toEqual([
        'var(--tms-color-primary)',
        'var(--tms-color-orange-strong)',
        'var(--tms-color-success)',
      ]);
    });

    it('draw the tasks by priority as bars, highest first', async () => {
      await render();
      await showCharts();

      expect(chartLabel('priority')).toBe('Tasks by priority: High 3, Medium 2, and Low 1');
    });

    it('colour the priorities like their badges', async () => {
      await render();
      await showCharts();

      const fills = Array.from(panel('priority').querySelectorAll('.bar'), (bar) =>
        bar.querySelector('rect.shape')?.getAttribute('fill'),
      );
      expect(fills).toEqual([
        'var(--tms-priority-high-fg)',
        'var(--tms-priority-medium-fg)',
        'var(--tms-priority-low-fg)',
      ]);
    });

    it('draw the tasks finished on each of the last seven days as columns', async () => {
      await render();
      await showCharts();

      expect(panel('daily').querySelector('.plot.vertical')).not.toBeNull();
      expect(panel('daily').querySelectorAll('.bar')).toHaveLength(7);
      // 4 December 2026 is a Friday: the 3rd and the 4th each have one finished task.
      expect(chartLabel('daily')).toBe(
        'Tasks completed per day, last 7 days: Sat 0, Sun 0, Mon 0, Tue 0, Wed 0, Thu 1, and Fri 1',
      );
    });

    it('count every task, whatever the board is filtered by', async () => {
      await render();
      await showCharts();

      TestBed.inject(TaskStore).setPriority('high');
      await fixture.whenStable();

      expect(chartLabel('status')).toContain('To Do 2 (33%)');
      expect(cards()[0].value).toBe('6');
    });

    it('follow the tasks as they change', async () => {
      await render();
      await showCharts();

      gateway.tasks.succeed([
        ...sixTasks(),
        makeTask({
          id: 'task-7',
          status: 'done',
          priority: 'low',
          dueDate: NEVER_DUE,
          completedAt: finishedOn(4, 10),
        }),
      ]);
      await fixture.whenStable();

      expect(cards()[0].value).toBe('7');
      expect(chartLabel('status')).toBe(
        'Tasks by status: To Do 2 (29%), In Progress 2 (29%), and Done 3 (43%)',
      );
      expect(chartLabel('priority')).toContain('Low 2');
      expect(chartLabel('daily')).toContain('Fri 2');
      expect(text(panel('status').querySelector('.count'))).toBe('7');
    });
  });

  describe('while the tasks load', () => {
    beforeEach(() => gateway.tasks.startLoading());

    it('shows skeletons in the cards and in place of every chart', async () => {
      await render();

      expect(host.querySelectorAll('app-stat-card[aria-busy="true"]')).toHaveLength(4);
      expect(host.querySelectorAll('app-chart-skeleton')).toHaveLength(3);
      expect(host.querySelector('.charts')?.getAttribute('aria-busy')).toBe('true');
    });

    it('shows no chart, so no number that is not there yet', async () => {
      await render();

      expect(await fixture.getDeferBlocks()).toHaveLength(0);
      expect(host.querySelector('[role="img"]')).toBeNull();
    });

    it('shows the charts once the tasks arrive', async () => {
      await render();

      gateway.tasks.succeed(sixTasks());
      await fixture.whenStable();
      await showCharts();

      expect(host.querySelector('.charts')?.getAttribute('aria-busy')).toBeNull();
      expect(chartLabel('status')).toContain('To Do 2');
    });
  });

  describe('when the tasks cannot be loaded', () => {
    beforeEach(() => gateway.tasks.fail(networkError));

    it('says so, with the reason, in an alert', async () => {
      await render();

      const alert = host.querySelector('app-error-banner');
      expect(alert?.getAttribute('role')).toBe('alert');
      expect(text(alert?.querySelector('.message'))).toBe(
        analyticsEn.load.failed.replace('{{reason}}', analyticsEn.errors.network),
      );
    });

    it('gives a plain reason for a failure that is not an HTTP error', async () => {
      gateway.tasks.fail(new Error('boom'));
      await render();

      expect(text(host.querySelector('app-error-banner .message'))).toBe(
        analyticsEn.load.failed.replace('{{reason}}', analyticsEn.errors.unknown),
      );
    });

    it('shows neither the numbers nor the charts, which would be zeros that are not true', async () => {
      await render();

      expect(host.querySelector('app-stat-card')).toBeNull();
      expect(host.querySelector('app-panel')).toBeNull();
    });

    it('tries again when asked', async () => {
      await render();

      host.querySelector<HTMLButtonElement>('app-error-banner button')?.click();

      expect(gateway.tasks.reloads).toBe(1);
      expect(gateway.users.reloads).toBe(1);
    });

    it('still has its heading', async () => {
      await render();

      expect(text(host.querySelector('h1'))).toBe(en.nav.analytics);
    });
  });

  describe('when there are no tasks', () => {
    beforeEach(() => gateway.tasks.succeed([]));

    it('says there is nothing to chart yet, and what to do about it', async () => {
      await render();

      const empty = host.querySelector('app-empty-state');
      expect(text(empty?.querySelector('.heading'))).toBe(analyticsEn.empty.heading);
      expect(text(empty?.querySelector('.hint'))).toBe(analyticsEn.empty.hint);
    });

    it('shows no card and no chart', async () => {
      await render();

      expect(host.querySelector('app-stat-card')).toBeNull();
      expect(host.querySelector('app-panel')).toBeNull();
    });

    it('shows the charts as soon as there is a task', async () => {
      await render();

      gateway.tasks.succeed(sixTasks());
      await fixture.whenStable();

      expect(host.querySelector('app-empty-state')).toBeNull();
      expect(host.querySelectorAll('app-panel')).toHaveLength(3);
    });
  });

  describe('in Arabic', () => {
    const digits = (value: number): string => new Intl.NumberFormat('ar').format(value);

    beforeEach(async () => {
      await switchTestLanguage('ar');
    });

    it('has its heading, labels and counted messages in Arabic, with the right plural form', async () => {
      await render();

      expect(text(host.querySelector('h1'))).toBe(ar.nav.analytics);
      expect(cards()[0].label).toBe(analyticsAr.summary.total);
      // Four is "few" in Arabic.
      expect(cards()[0].change).toBe(analyticsAr.summary.open.few.replace('{{count}}', digits(4)));
      expect(cards()[2].change).toBe(analyticsAr.summary.waiting.two);
    });

    it('writes the numbers of the cards in the digits of the language', async () => {
      await render();

      expect(cards().map((card) => card.value)).toEqual([6, 2, 2, 1].map(digits));
    });

    it('names the charts and their values in Arabic', async () => {
      await render();
      await showCharts();

      expect(chartLabel('status').startsWith(`${analyticsAr.status.title}: `)).toBe(true);
      expect(chartLabel('status')).toContain(analyticsAr.status.in_progress);
      expect(chartLabel('status')).toContain(digits(2));
      expect(chartLabel('priority')).toContain(analyticsAr.priority.high);
    });

    it('titles the panels in Arabic', async () => {
      await render();

      const titles = Array.from(host.querySelectorAll('app-panel .title'), text);
      expect(titles).toEqual([
        analyticsAr.status.title,
        analyticsAr.priority.title,
        analyticsAr.daily.title,
      ]);
    });
  });
});
