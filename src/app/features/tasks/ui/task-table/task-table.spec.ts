import { HarnessLoader } from '@angular/cdk/testing';
import { ICONS } from '@shared/ui/icon/icons';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatMenuHarness } from '@angular/material/menu/testing';
import { MatSortHarness } from '@angular/material/sort/testing';
import { TranslocoService } from '@jsverse/transloco';

import { makeTask, SARAH } from '@testing/task-fixtures';
import { provideTasksTestTransloco } from '@testing/tasks-transloco';
import { Task } from '../../domain/task';
import { TaskSort } from '../../domain/task-sort';
import { TaskMoveRequest } from '../task-column/task-column';
import { TaskTable } from './task-table';

const WRITE = makeTask({
  id: 'write',
  title: 'Write report',
  status: 'todo',
  priority: 'high',
  dueDate: '2026-12-06',
});
const REVIEW = makeTask({
  id: 'review',
  title: 'Review report',
  status: 'in_progress',
  priority: 'low',
  dueDate: '2026-12-01',
  assignee: SARAH,
});

describe('TaskTable', () => {
  let fixture: ComponentFixture<TaskTable>;
  let loader: HarnessLoader;
  let host: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideTasksTestTransloco()] });
    fixture = TestBed.createComponent(TaskTable);
    host = fixture.nativeElement;
    loader = TestbedHarnessEnvironment.loader(fixture);
  });

  async function render(
    tasks: readonly Task[],
    inputs: { overdueIds?: ReadonlySet<string>; sort?: TaskSort | null } = {},
  ): Promise<void> {
    fixture.componentRef.setInput('tasks', tasks);
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    await fixture.whenStable();
  }

  const rows = (): HTMLTableRowElement[] => [
    ...host.querySelectorAll<HTMLTableRowElement>('tr[mat-row]'),
  ];
  const text = (element: Element | null): string | undefined =>
    element?.textContent?.replace(/\s+/g, ' ').trim();
  const cells = (row: HTMLTableRowElement): (string | undefined)[] =>
    [...row.querySelectorAll('td')].map((cell) => text(cell));

  describe('content', () => {
    it('is a table named "Tasks"', async () => {
      await render([WRITE]);

      expect(host.querySelector('table')?.getAttribute('aria-label')).toBe('Tasks');
    });

    it('has a header for every column, the last one only for screen readers', async () => {
      await render([WRITE]);

      const headers = [...host.querySelectorAll('th')].map((header) => text(header));

      expect(headers).toEqual(['Title', 'Status', 'Priority', 'Assignee', 'Due date', 'Actions']);
      expect(host.querySelector('th.cell-actions .visually-hidden')).not.toBeNull();
    });

    it('has a row per task, in the order given', async () => {
      await render([REVIEW, WRITE]);

      expect(rows().map((row) => text(row.querySelector('.title-button')))).toEqual([
        'Review report',
        'Write report',
      ]);
    });

    it('shows what each column says about a task', async () => {
      await render([WRITE]);

      const [title, status, priority, assignee, due] = cells(rows()[0]);

      expect(title).toBe('Write report');
      expect(status).toBe('To Do');
      expect(priority).toBe('High');
      expect(assignee).toBe('JD John Doe');
      expect(due).toBe('Dec 6, 2026');
    });

    it('writes the due date as a time element machines can read', async () => {
      await render([WRITE]);

      expect(host.querySelector('time')?.getAttribute('datetime')).toBe('2026-12-06');
    });

    it('shows text that is not a date as it is', async () => {
      await render([makeTask({ dueDate: 'soon' })]);

      expect(text(host.querySelector('time'))).toBe('soon');
    });

    it('exposes the status for styling', async () => {
      await render([REVIEW]);

      expect(host.querySelector('.status')?.getAttribute('data-status')).toBe('in_progress');
    });

    it('writes dates and headers in Arabic after a language switch', async () => {
      await render([WRITE]);

      TestBed.inject(TranslocoService).setActiveLang('ar');
      await new Promise((resolve) => setTimeout(resolve));
      await fixture.whenStable();

      expect(text(host.querySelector('th'))).toBe('العنوان');
      expect(text(host.querySelector('time'))).toBe(
        new Intl.DateTimeFormat('ar', { dateStyle: 'medium' }).format(new Date(2026, 11, 6)),
      );
    });

    it('shows no rows for no tasks', async () => {
      await render([]);

      expect(rows()).toHaveLength(0);
      expect(host.querySelectorAll('th')).toHaveLength(6);
    });

    it('keeps a task its own row when the rows are re-sorted', async () => {
      await render([WRITE, REVIEW]);
      const before = new Map(rows().map((row) => [text(row.querySelector('.title-button')), row]));

      await render([REVIEW, WRITE]);

      for (const row of rows()) {
        expect(row).toBe(before.get(text(row.querySelector('.title-button'))));
      }
    });
  });

  describe('overdue tasks', () => {
    it('are flagged on their row, with an icon and a word for screen readers', async () => {
      await render([WRITE, REVIEW], { overdueIds: new Set(['review']) });

      const [first, second] = rows();

      expect(first.classList).not.toContain('row--overdue');
      expect(first.querySelector('.due app-icon')).toBeNull();
      expect(second.classList).toContain('row--overdue');
      expect(text(second.querySelector('.due app-icon'))).toBe(ICONS.warning);
      expect(text(second.querySelector('.due .visually-hidden'))).toBe('Overdue');
      expect(second.querySelector('.due--overdue')).not.toBeNull();
    });

    it('are not flagged unless the owner says so', async () => {
      await render([REVIEW]);

      expect(host.querySelector('.row--overdue')).toBeNull();
    });
  });

  describe('sorting', () => {
    it('has a sort button in every header but the actions one', async () => {
      await render([WRITE]);

      const sort = await loader.getHarness(MatSortHarness);

      expect(await sort.getSortHeaders()).toHaveLength(5);
    });

    it('reports ascending, then descending, then no sort, as a header is pressed again', async () => {
      const sorts: (TaskSort | null)[] = [];
      fixture.componentInstance.sortChange.subscribe((value) => sorts.push(value));
      await render([WRITE]);
      const [, status] = await (await loader.getHarness(MatSortHarness)).getSortHeaders();

      await status.click();
      await status.click();
      await status.click();

      expect(sorts).toEqual([
        { field: 'status', direction: 'asc' },
        { field: 'status', direction: 'desc' },
        null,
      ]);
    });

    it('reports the column of the header pressed', async () => {
      const sorts: (TaskSort | null)[] = [];
      fixture.componentInstance.sortChange.subscribe((value) => sorts.push(value));
      await render([WRITE]);

      const headers = await (await loader.getHarness(MatSortHarness)).getSortHeaders();
      for (const header of headers) {
        await header.click();
      }

      expect(sorts.map((value) => value?.field)).toEqual([
        'title',
        'status',
        'priority',
        'assignee',
        'dueDate',
      ]);
    });

    it('shows the sort it is given on the header of that column', async () => {
      await render([WRITE], { sort: { field: 'priority', direction: 'desc' } });

      const headers = await (await loader.getHarness(MatSortHarness)).getSortHeaders();
      const directions = await Promise.all(headers.map((header) => header.getSortDirection()));

      expect(directions).toEqual(['', '', 'desc', '', '']);
    });

    it('shows no arrow when it is not sorted', async () => {
      await render([WRITE], { sort: null });

      const headers = await (await loader.getHarness(MatSortHarness)).getSortHeaders();

      expect(await Promise.all(headers.map((header) => header.getSortDirection()))).toEqual([
        '',
        '',
        '',
        '',
        '',
      ]);
    });
  });

  describe('actions', () => {
    it('opens the editor from the title', async () => {
      const edited: Task[] = [];
      fixture.componentInstance.edit.subscribe((task) => edited.push(task));
      await render([WRITE, REVIEW]);

      rows()[1].querySelector<HTMLButtonElement>('.title-button')?.click();

      expect(edited).toEqual([REVIEW]);
    });

    it('opens the editor from the row menu', async () => {
      const edited: Task[] = [];
      fixture.componentInstance.edit.subscribe((task) => edited.push(task));
      await render([WRITE, REVIEW]);

      const menu = (await loader.getAllHarnesses(MatMenuHarness))[0];
      await menu.clickItem({ text: /Edit/ });

      expect(edited).toEqual([WRITE]);
    });

    it('asks to delete the task of the row whose menu was used', async () => {
      const removed: Task[] = [];
      fixture.componentInstance.remove.subscribe((task) => removed.push(task));
      await render([WRITE, REVIEW]);

      const menu = (await loader.getAllHarnesses(MatMenuHarness))[1];
      await menu.clickItem({ text: /Delete/ });

      expect(removed).toEqual([REVIEW]);
    });

    it('says where the task of the row was asked to move', async () => {
      const moves: TaskMoveRequest[] = [];
      fixture.componentInstance.move.subscribe((request) => moves.push(request));
      await render([WRITE, REVIEW]);

      const menu = (await loader.getAllHarnesses(MatMenuHarness))[0];
      await menu.clickItem({ text: /Move to/ }, { text: 'Done' });

      expect(moves).toEqual([{ task: WRITE, status: 'done' }]);
    });
  });
});
