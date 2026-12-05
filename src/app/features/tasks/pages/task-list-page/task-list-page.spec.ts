import { BreakpointObserver, BreakpointState } from '@angular/cdk/layout';
import { HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatButtonHarness } from '@angular/material/button/testing';
import { MatPaginatorHarness } from '@angular/material/paginator/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatSnackBarHarness } from '@angular/material/snack-bar/testing';
import { MatSortHarness } from '@angular/material/sort/testing';
import { By } from '@angular/platform-browser';
import { BehaviorSubject } from 'rxjs';

import tasksAr from '../../../../../../public/i18n/tasks/ar.json';
import { FakeTaskGateway, provideFakeTaskGateway } from '../../../../../testing/fake-task-gateway';
import { provideNoMaterialAnimations } from '../../../../../testing/material-animations';
import { makeTask, makeTasks, USERS } from '../../../../../testing/task-fixtures';
import { provideTasksTestTransloco } from '../../../../../testing/tasks-transloco';
import { AppError } from '../../../../core/http/app-error';
import { NOW } from '../../../../shared/utils/clock';
import { Task } from '../../domain/task';
import { TaskGateway } from '../../data/task-gateway';
import { TaskStore } from '../../state/task.store';
import { TaskDialogService } from '../../task-dialog.service';
import { TaskTable } from '../../ui/task-table/task-table';
import { TaskListPage } from './task-list-page';

/** Friday 4 December 2026, local noon. */
const TODAY = new Date(2026, 11, 4, 12, 0, 0);

const networkError = new AppError({
  kind: 'network',
  status: 0,
  message: 'offline',
  url: 'api/tasks',
});

/** Twelve tasks, `Task 01` to `Task 12`, in that API order. */
const twelve = (): Task[] =>
  Array.from({ length: 12 }, (_, index) =>
    makeTask({ id: `task-${index + 1}`, title: `Task ${String(index + 1).padStart(2, '0')}` }),
  );

describe('TaskListPage', () => {
  let fixture: ComponentFixture<TaskListPage>;
  let page: HarnessLoader;
  let overlay: HarnessLoader;
  let gateway: FakeTaskGateway;
  let store: TaskStore;
  let phone: BehaviorSubject<BreakpointState>;
  let dialogs: {
    openCreate: ReturnType<typeof vi.fn>;
    openEdit: ReturnType<typeof vi.fn>;
    confirmDelete: ReturnType<typeof vi.fn>;
  };

  function configure(lang = 'en'): void {
    localStorage.clear();
    phone = new BehaviorSubject<BreakpointState>({ matches: false, breakpoints: {} });
    dialogs = {
      openCreate: vi.fn().mockResolvedValue(undefined),
      openEdit: vi.fn().mockResolvedValue(undefined),
      confirmDelete: vi.fn().mockResolvedValue(false),
    };
    TestBed.configureTestingModule({
      providers: [
        provideFakeTaskGateway(),
        provideTasksTestTransloco(lang),
        provideNoMaterialAnimations(),
        { provide: NOW, useValue: () => TODAY },
        { provide: TaskDialogService, useValue: dialogs },
        { provide: BreakpointObserver, useValue: { observe: () => phone } },
      ],
    });
    gateway = TestBed.inject(TaskGateway) as FakeTaskGateway;
    gateway.tasks.succeed(makeTasks());
    gateway.users.succeed(USERS);
    store = TestBed.inject(TaskStore);
  }

  beforeEach(() => configure());

  afterEach(() => TestBed.inject(MatSnackBar).dismiss());

  async function render(): Promise<void> {
    fixture = TestBed.createComponent(TaskListPage);
    page = TestbedHarnessEnvironment.loader(fixture);
    overlay = TestbedHarnessEnvironment.documentRootLoader(fixture);
    fixture.detectChanges();
    await fixture.whenStable();
  }

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
  }

  const host = (): HTMLElement => fixture.nativeElement as HTMLElement;

  const table = (): TaskTable =>
    fixture.debugElement.query(By.directive(TaskTable)).componentInstance as TaskTable;

  /** The titles in the rows of the table, top to bottom. */
  const titles = (): string[] =>
    Array.from(host().querySelectorAll('tr[mat-row] .title-button')).map(
      (element) => element.textContent?.trim() ?? '',
    );

  const paginator = (): Promise<MatPaginatorHarness> => page.getHarness(MatPaginatorHarness);

  const snackbar = (): Promise<string> =>
    vi.waitFor(async () => (await overlay.getHarness(MatSnackBarHarness)).getMessage(), {
      timeout: 3000,
    });

  /** A status chip of the filter bar; the chips are plain buttons, so no Material harness. */
  const chip = (label: string): HTMLButtonElement =>
    Array.from(host().querySelectorAll<HTMLButtonElement>('.chip')).find(
      (element) => element.textContent?.trim() === label,
    ) as HTMLButtonElement;

  async function sortBy(label: string): Promise<void> {
    const [header] = await (await page.getHarness(MatSortHarness)).getSortHeaders({ label });
    await header.click();
  }

  describe('with a few tasks', () => {
    beforeEach(render);

    it('has a heading, the filter bar, the table and the paginator', async () => {
      expect(host().querySelector('h1')?.textContent?.trim()).toBe('All tasks');
      expect(host().querySelector('app-task-filter-bar')).not.toBeNull();
      expect(host().querySelector('app-task-table-skeleton')).toBeNull();
      expect(await (await paginator()).getRangeLabel()).toBe('1–6 of 6');
    });

    it('lists the tasks in the order the API gave', () => {
      expect(titles()).toEqual([
        'Prepare Q4 budget report',
        'Update documentation',
        'Implement user authentication',
        'Optimize database queries',
        'Fix critical login bug',
        'Setup CI/CD pipeline',
      ]);
    });

    it('sorts by a column, flips the sort on a second press, and clears it on a third', async () => {
      await sortBy('Title');
      expect(titles()).toEqual([
        'Fix critical login bug',
        'Implement user authentication',
        'Optimize database queries',
        'Prepare Q4 budget report',
        'Setup CI/CD pipeline',
        'Update documentation',
      ]);
      expect(table().sort()).toEqual({ field: 'title', direction: 'asc' });

      await sortBy('Title');
      expect(titles()[0]).toBe('Update documentation');
      expect(table().sort()).toEqual({ field: 'title', direction: 'desc' });

      await sortBy('Title');
      expect(titles()[0]).toBe('Prepare Q4 budget report');
      expect(table().sort()).toBeNull();
    });

    it('narrows the table with the filter bar', async () => {
      chip('Done').click();
      await settle();

      expect(titles()).toEqual(['Fix critical login bug', 'Setup CI/CD pipeline']);
      expect(await (await paginator()).getRangeLabel()).toBe('1–2 of 2');
    });

    it('follows what the store knows, such as a new task', async () => {
      gateway.tasks.succeed([...makeTasks(), makeTask({ id: 'task-7', title: 'Seventh' })]);
      await settle();

      expect(titles()).toHaveLength(7);
    });

    it('moves a task from its menu and says where it went', async () => {
      const [task] = makeTasks();

      table().move.emit({ task, status: 'done' });

      expect(await snackbar()).toBe('Moved “Prepare Q4 budget report” to Done');
      expect(gateway.calls.patchStatus.map((call) => call.id)).toEqual(['task-1']);
    });

    it('edits and deletes through the dialog service', () => {
      const [task] = makeTasks();

      table().edit.emit(task);
      table().remove.emit(task);

      expect(dialogs.openEdit).toHaveBeenCalledWith(task);
      expect(dialogs.confirmDelete).toHaveBeenCalledWith(task);
    });

    it('opens the form for a new task from the filter bar', async () => {
      await (await page.getHarness(MatButtonHarness.with({ selector: '.new-task' }))).click();

      expect(dialogs.openCreate).toHaveBeenCalledTimes(1);
      expect(dialogs.openCreate.mock.calls[0][0]).toBeUndefined();
    });

    it('offers the page size menu on a wide screen and drops it on a phone', async () => {
      expect(host().querySelector('.mat-mdc-paginator-page-size')).not.toBeNull();

      phone.next({ matches: true, breakpoints: {} });
      await settle();

      expect(host().querySelector('.mat-mdc-paginator-page-size')).toBeNull();
      phone.next({ matches: false, breakpoints: {} });
      await settle();
      expect(host().querySelector('.mat-mdc-paginator-page-size')).not.toBeNull();
    });
  });

  describe('with more tasks than a page holds', () => {
    beforeEach(async () => {
      gateway.tasks.succeed(twelve());
      await render();
    });

    it('shows the first ten', async () => {
      expect(titles()).toHaveLength(10);
      expect(titles()[0]).toBe('Task 01');
      expect(titles()[9]).toBe('Task 10');
      expect(await (await paginator()).getRangeLabel()).toBe('1–10 of 12');
    });

    it('pages forwards and back', async () => {
      const bar = await paginator();

      await bar.goToNextPage();
      expect(titles()).toEqual(['Task 11', 'Task 12']);
      expect(await bar.getRangeLabel()).toBe('11–12 of 12');

      await bar.goToPreviousPage();
      expect(titles()[0]).toBe('Task 01');
    });

    it('jumps to the last page and back to the first', async () => {
      const bar = await paginator();

      await bar.goToLastPage();
      expect(titles()).toEqual(['Task 11', 'Task 12']);

      await bar.goToFirstPage();
      expect(titles()[0]).toBe('Task 01');
    });

    it('shows more on a page when asked, and keeps the new size', async () => {
      const bar = await paginator();

      await bar.setPageSize(25);

      expect(titles()).toHaveLength(12);
      expect(await bar.getPageSize()).toBe(25);
      expect(await bar.getRangeLabel()).toBe('1–12 of 12');
    });

    it('starts again from the first page when the filters change', async () => {
      await (await paginator()).goToNextPage();
      expect(titles()).toHaveLength(2);

      store.setPriority('high');
      await settle();

      expect(titles()).toHaveLength(10);
      expect(titles()[0]).toBe('Task 01');
    });

    it('starts again from the first page when the order changes', async () => {
      await (await paginator()).goToNextPage();

      await sortBy('Title');

      expect(titles()[0]).toBe('Task 01');
      expect(await (await paginator()).getRangeLabel()).toBe('1–10 of 12');
    });

    it('sorts every task, not just the page on screen, before it pages', async () => {
      await sortBy('Title');
      await sortBy('Title');

      expect(titles()[0]).toBe('Task 12');
      await (await paginator()).goToNextPage();
      expect(titles()).toEqual(['Task 02', 'Task 01']);
    });

    it('steps back a page when the one it was on has emptied', async () => {
      const bar = await paginator();
      await bar.goToNextPage();
      expect(titles()).toEqual(['Task 11', 'Task 12']);

      await store.remove('task-11');
      await store.remove('task-12');
      await settle();

      expect(titles()).toHaveLength(10);
      expect(await bar.getRangeLabel()).toBe('1–10 of 10');
    });
  });

  describe('while loading', () => {
    it('stays blank for a moment, then shows the skeleton, then the table', async () => {
      gateway.tasks.startLoading();
      await render();

      expect(host().querySelector('app-task-table')).toBeNull();
      expect(host().querySelector('app-task-table-skeleton')).toBeNull();

      await vi.waitFor(
        () => {
          fixture.detectChanges();
          expect(host().querySelector('app-task-table-skeleton')).not.toBeNull();
        },
        { timeout: 2000 },
      );
      expect(host().querySelector('.content')?.getAttribute('aria-busy')).toBe('true');

      gateway.tasks.succeed(makeTasks());
      await settle();

      expect(host().querySelector('app-task-table-skeleton')).toBeNull();
      expect(host().querySelector('.content')?.getAttribute('aria-busy')).toBeNull();
      expect(titles()).toHaveLength(6);
    });
  });

  describe('when loading fails', () => {
    beforeEach(async () => {
      gateway.tasks.fail(networkError);
      await render();
    });

    it('shows an alert that says why, instead of the table', () => {
      const alert = host().querySelector('app-task-load-error app-error-banner');

      expect(alert?.getAttribute('role')).toBe('alert');
      expect(alert?.textContent).toContain(
        'We could not load your tasks. The server could not be reached. Check your connection.',
      );
      expect(host().querySelector('app-task-table')).toBeNull();
      expect(host().querySelector('mat-paginator')).toBeNull();
    });

    it('loads everything again from "Try again"', async () => {
      await (await page.getHarness(MatButtonHarness.with({ text: 'Try again' }))).click();

      expect([gateway.tasks.reloads, gateway.users.reloads]).toEqual([1, 1]);
    });
  });

  describe('when there is nothing to show', () => {
    it('says there are no tasks yet, and offers to add one', async () => {
      gateway.tasks.succeed([]);
      await render();

      expect(host().querySelector('app-empty-state')?.textContent).toContain('No tasks yet');
      expect(host().querySelector('mat-paginator')).toBeNull();

      await (
        await page.getHarness(
          MatButtonHarness.with({ ancestor: 'app-empty-state', text: '+ Add task' }),
        )
      ).click();

      expect(dialogs.openCreate).toHaveBeenCalledTimes(1);
    });

    it('says what the search found nothing for, and clears it on request', async () => {
      await render();

      store.setQuery('zzz');
      await settle();

      expect(host().querySelector('app-task-no-matches')?.textContent).toContain(
        'No tasks match “zzz”',
      );
      expect(host().querySelector('app-task-table')).toBeNull();

      await (
        await page.getHarness(MatButtonHarness.with({ ancestor: 'app-task-no-matches' }))
      ).click();
      await settle();

      expect(store.hasActiveFilters()).toBe(false);
      expect(titles()).toHaveLength(6);
    });
  });

  describe('in Arabic', () => {
    beforeEach(async () => {
      TestBed.resetTestingModule();
      configure('ar');
      await render();
    });

    it('is worded in Arabic, paginator included', async () => {
      const digits = new Intl.NumberFormat('ar');

      expect(host().querySelector('h1')?.textContent?.trim()).toBe(tasksAr.list.title);
      expect(await (await paginator()).getRangeLabel()).toBe(
        tasksAr.list.paginator.range
          .replace('{{start}}', digits.format(1))
          .replace('{{end}}', digits.format(6))
          .replace('{{total}}', digits.format(6)),
      );
    });
  });
});
