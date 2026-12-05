import { HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatButtonHarness } from '@angular/material/button/testing';
import { MatSelectHarness } from '@angular/material/select/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatSnackBarHarness } from '@angular/material/snack-bar/testing';
import { By } from '@angular/platform-browser';
import { throwError } from 'rxjs';

import { FakeTaskGateway, provideFakeTaskGateway } from '../../../../../testing/fake-task-gateway';
import { provideNoMaterialAnimations } from '../../../../../testing/material-animations';
import { makeTasks, MIKE, USERS } from '../../../../../testing/task-fixtures';
import { provideTasksTestTransloco } from '../../../../../testing/tasks-transloco';
import { AppError } from '../../../../core/http/app-error';
import { NOW } from '../../../../shared/utils/clock';
import { TaskGateway } from '../../data/task-gateway';
import { TaskStore } from '../../state/task.store';
import { TaskDialogService } from '../../task-dialog.service';
import { TaskBoard } from '../../ui/task-board/task-board';
import { BoardPage } from './board-page';

/** Friday 4 December 2026, local noon. */
const TODAY = new Date(2026, 11, 4, 12, 0, 0);

const networkError = new AppError({
  kind: 'network',
  status: 0,
  message: 'offline',
  url: 'api/tasks',
});

describe('BoardPage', () => {
  let fixture: ComponentFixture<BoardPage>;
  let page: HarnessLoader;
  let overlay: HarnessLoader;
  let gateway: FakeTaskGateway;
  let store: TaskStore;
  let dialogs: {
    openCreate: ReturnType<typeof vi.fn>;
    openEdit: ReturnType<typeof vi.fn>;
    confirmDelete: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    localStorage.clear();
    dialogs = {
      openCreate: vi.fn().mockResolvedValue(undefined),
      openEdit: vi.fn().mockResolvedValue(undefined),
      confirmDelete: vi.fn().mockResolvedValue(false),
    };
    TestBed.configureTestingModule({
      providers: [
        provideFakeTaskGateway(),
        provideTasksTestTransloco(),
        provideNoMaterialAnimations(),
        { provide: NOW, useValue: () => TODAY },
        { provide: TaskDialogService, useValue: dialogs },
      ],
    });
    gateway = TestBed.inject(TaskGateway) as FakeTaskGateway;
    gateway.tasks.succeed(makeTasks());
    gateway.users.succeed(USERS);
    store = TestBed.inject(TaskStore);
  });

  afterEach(() => TestBed.inject(MatSnackBar).dismiss());

  async function render(): Promise<void> {
    fixture = TestBed.createComponent(BoardPage);
    page = TestbedHarnessEnvironment.loader(fixture);
    overlay = TestbedHarnessEnvironment.documentRootLoader(fixture);
    fixture.detectChanges();
    await fixture.whenStable();
  }

  const host = (): HTMLElement => fixture.nativeElement as HTMLElement;

  const board = (): TaskBoard =>
    fixture.debugElement.query(By.directive(TaskBoard)).componentInstance as TaskBoard;

  /** The titles of the cards in a column, top to bottom. */
  const titles = (status: string): string[] =>
    Array.from(host().querySelectorAll(`section[data-status="${status}"] h3.title`)).map(
      (element) => element.textContent?.trim() ?? '',
    );

  const columnHeadings = (): string[] =>
    Array.from(host().querySelectorAll('app-task-column h2')).map(
      (element) => element.textContent?.trim() ?? '',
    );

  const snackbar = (): Promise<string> =>
    vi.waitFor(async () => (await overlay.getHarness(MatSnackBarHarness)).getMessage(), {
      timeout: 3000,
    });

  /** A status chip of the filter bar; the chips are plain buttons, so no Material harness. */
  const chip = (label: string): HTMLButtonElement =>
    Array.from(host().querySelectorAll<HTMLButtonElement>('.chip')).find(
      (element) => element.textContent?.trim() === label,
    ) as HTMLButtonElement;

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
  }

  describe('with tasks', () => {
    beforeEach(render);

    it('shows the board once the tasks are in, under the filter bar', () => {
      expect(host().querySelector('app-task-filter-bar')).not.toBeNull();
      expect(columnHeadings()).toEqual(['To Do', 'In Progress', 'Done']);
      expect(titles('todo')).toEqual(['Prepare Q4 budget report', 'Update documentation']);
      expect(titles('in_progress')).toEqual([
        'Implement user authentication',
        'Optimize database queries',
      ]);
      expect(host().querySelector('app-task-board-skeleton')).toBeNull();
      expect(host().querySelector('.content')?.getAttribute('aria-busy')).toBeNull();
    });

    it('shows every column on a phone until a status is chosen, then only that one', async () => {
      expect(board().mobileColumn()).toBeNull();

      store.setStatus('in_progress');
      await settle();

      expect(board().mobileColumn()).toBe('in_progress');
      store.setStatus('all');
      await settle();
      expect(board().mobileColumn()).toBeNull();
    });

    it('narrows the board through the status chips and keeps all three columns', async () => {
      chip('Done').click();
      await settle();

      expect(store.status()).toBe('done');
      expect(columnHeadings()).toEqual(['To Do', 'In Progress', 'Done']);
      expect(titles('todo')).toEqual([]);
      expect(titles('done')).toEqual(['Fix critical login bug', 'Setup CI/CD pipeline']);
    });

    it('tells the search apart from the filters when nothing matches', async () => {
      store.setQuery('  zzz  ');
      await settle();

      const empty = host().querySelector('app-empty-state');
      expect(host().querySelector('app-task-board')).toBeNull();
      expect(empty?.getAttribute('role')).toBe('status');
      expect(empty?.textContent).toContain('No tasks match “zzz”');
      expect(empty?.textContent).toContain('Try a different search or clear the filters.');
    });

    it('says only that the filters match nothing when there is no search text', async () => {
      store.setPriority('low');
      store.setAssignee('user-002');
      await settle();

      expect(host().querySelector('app-empty-state')?.textContent).toContain(
        'No tasks match your filters',
      );
    });

    it('brings the board back with the empty message’s "Clear filters"', async () => {
      store.setAssignee(MIKE.id);
      store.setPriority('high');
      await settle();
      expect(host().querySelector('app-task-board')).toBeNull();

      await (await page.getHarness(MatButtonHarness.with({ ancestor: 'app-empty-state' }))).click();
      await settle();

      expect(store.hasActiveFilters()).toBe(false);
      expect(host().querySelector('app-task-board')).not.toBeNull();
    });

    it('sends the priority and assignee dropdowns to the store, and clears them again', async () => {
      const priority = await page.getHarness(MatSelectHarness.with({ selector: '.priority' }));
      await priority.open();
      await priority.clickOptions({ text: 'High' });
      const assignee = await page.getHarness(MatSelectHarness.with({ selector: '.assignee' }));
      await assignee.open();
      await assignee.clickOptions({ text: 'John Doe' });
      await settle();

      expect([store.priority(), store.assigneeId()]).toEqual(['high', 'user-001']);
      expect(titles('todo')).toEqual(['Prepare Q4 budget report']);

      await (
        await page.getHarness(
          MatButtonHarness.with({ ancestor: 'app-task-filter-bar', text: 'Clear filters' }),
        )
      ).click();

      expect(store.hasActiveFilters()).toBe(false);
    });

    it('places a dropped card through the store, in the position it was dropped', async () => {
      board().placed.emit({ taskId: 'task-1', status: 'done', index: 0 });
      await settle();

      expect(gateway.calls.patchStatus.map((call) => [call.id, call.patch.status])).toEqual([
        ['task-1', 'done'],
      ]);
      expect(titles('done')[0]).toBe('Prepare Q4 budget report');
      expect(titles('todo')).toEqual(['Update documentation']);
    });

    it('moves a card from its menu and says where it went', async () => {
      const [task] = makeTasks();

      board().move.emit({ task, status: 'in_progress' });

      expect(await snackbar()).toBe('Moved “Prepare Q4 budget report” to In Progress');
      expect(gateway.calls.patchStatus.map((call) => call.id)).toEqual(['task-1']);
    });

    it('does not claim a move the server refused', async () => {
      gateway.handlers.patchStatus = () =>
        throwError(() => new AppError({ kind: 'server', status: 500, message: 'x', url: 'x' }));
      const [task] = makeTasks();

      board().move.emit({ task, status: 'done' });

      expect(await snackbar()).toBe(
        'Could not move “Prepare Q4 budget report”. The server had a problem. Try again in a moment.',
      );
      expect(titles('todo')).toContain('Prepare Q4 budget report');
    });

    it('ignores a move to the column the task is already in', async () => {
      const [task] = makeTasks();

      board().move.emit({ task, status: task.status });
      await settle();

      expect(gateway.calls.patchStatus).toEqual([]);
      expect(document.querySelector('mat-snack-bar-container')).toBeNull();
    });

    it('opens the form for a new task from the filter bar', async () => {
      await (await page.getHarness(MatButtonHarness.with({ selector: '.new-task' }))).click();

      expect(dialogs.openCreate).toHaveBeenCalledTimes(1);
      expect(dialogs.openCreate.mock.calls[0][0]).toBeUndefined();
    });

    it('opens the form with the status of the column whose "+ Add task" was pressed', async () => {
      store.setStatus('in_progress');
      await settle();

      await (
        await page.getHarness(
          MatButtonHarness.with({ ancestor: 'section[data-status="done"]', text: '+ Add task' }),
        )
      ).click();

      expect(dialogs.openCreate).toHaveBeenCalledWith({ status: 'done' });
    });

    it('edits and deletes through the dialog service', () => {
      const [task] = makeTasks();

      board().edit.emit(task);
      board().remove.emit(task);

      expect(dialogs.openEdit).toHaveBeenCalledWith(task);
      expect(dialogs.confirmDelete).toHaveBeenCalledWith(task);
    });
  });

  describe('while loading', () => {
    it('stays blank for a moment, then shows the skeleton, then the board', async () => {
      gateway.tasks.startLoading();
      await render();

      expect(host().querySelector('app-task-board')).toBeNull();
      expect(host().querySelector('app-task-board-skeleton')).toBeNull();

      await vi.waitFor(
        () => {
          fixture.detectChanges();
          expect(host().querySelector('app-task-board-skeleton')).not.toBeNull();
        },
        { timeout: 2000 },
      );
      expect(host().querySelector('.content')?.getAttribute('aria-busy')).toBe('true');

      gateway.tasks.succeed(makeTasks());
      await settle();

      expect(host().querySelector('app-task-board-skeleton')).toBeNull();
      expect(host().querySelector('.content')?.getAttribute('aria-busy')).toBeNull();
      expect(columnHeadings()).toEqual(['To Do', 'In Progress', 'Done']);
    });
  });

  describe('when loading fails', () => {
    beforeEach(async () => {
      gateway.tasks.fail(networkError);
      await render();
    });

    it('shows an alert that says why, instead of the board', () => {
      const alert = host().querySelector('app-error-banner');

      expect(alert?.getAttribute('role')).toBe('alert');
      expect(alert?.textContent).toContain(
        'We could not load your tasks. The server could not be reached. Check your connection.',
      );
      expect(host().querySelector('app-task-board')).toBeNull();
    });

    it('loads everything again from "Try again" and shows the board when that works', async () => {
      await (await page.getHarness(MatButtonHarness.with({ text: 'Try again' }))).click();

      expect([gateway.tasks.reloads, gateway.users.reloads, gateway.statistics.reloads]).toEqual([
        1, 1, 1,
      ]);

      gateway.tasks.succeed(makeTasks());
      await settle();
      expect(host().querySelector('app-error-banner')).toBeNull();
      expect(host().querySelector('app-task-board')).not.toBeNull();
    });
  });
});
