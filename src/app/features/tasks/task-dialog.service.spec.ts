import { HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatButtonHarness } from '@angular/material/button/testing';
import { MatDialog } from '@angular/material/dialog';
import { MatDialogHarness } from '@angular/material/dialog/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatSnackBarHarness } from '@angular/material/snack-bar/testing';
import { throwError } from 'rxjs';

import { FakeTaskGateway, provideFakeTaskGateway } from '../../../testing/fake-task-gateway';
import { provideNoMaterialAnimations } from '../../../testing/material-animations';
import { clickPlainButton } from '../../../testing/plain-button-harness';
import { makeTask, makeTasks, SARAH, USERS } from '../../../testing/task-fixtures';
import { fillTaskForm, selectField, textField } from '../../../testing/task-form-harness';
import { provideTasksTestTransloco } from '../../../testing/tasks-transloco';
import { AppError } from '../../core/http/app-error';
import { NOW } from '../../shared/utils/clock';
import { TaskGateway } from './data/task-gateway';
import { TaskDialogService } from './task-dialog.service';
import { TaskStore } from './state/task.store';

@Component({ template: '', changeDetection: ChangeDetectionStrategy.OnPush })
class Host {}

/** Friday 4 December 2026, local noon. */
const TODAY = new Date(2026, 11, 4, 12, 0, 0);

const serverError = new AppError({
  kind: 'server',
  status: 500,
  message: 'boom',
  url: 'api/tasks',
});

describe('TaskDialogService', () => {
  let fixture: ComponentFixture<Host>;
  let overlay: HarnessLoader;
  let service: TaskDialogService;
  let store: TaskStore;
  let gateway: FakeTaskGateway;

  // The form dialog is loaded on demand. Loading it once up front keeps the first test from paying
  // for a cold import, which takes seconds on a busy machine, inside its own timeout.
  beforeAll(async () => {
    await import('./ui/task-form-dialog/task-form-dialog');
  }, 30_000);

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideFakeTaskGateway(),
        provideTasksTestTransloco(),
        provideNoMaterialAnimations(),
        { provide: NOW, useValue: () => TODAY },
      ],
    });
    gateway = TestBed.inject(TaskGateway) as FakeTaskGateway;
    gateway.tasks.succeed(makeTasks());
    gateway.users.succeed(USERS);
    store = TestBed.inject(TaskStore);
    service = TestBed.inject(TaskDialogService);
    fixture = TestBed.createComponent(Host);
    overlay = TestbedHarnessEnvironment.documentRootLoader(fixture);
  });

  afterEach(() => {
    TestBed.inject(MatDialog).closeAll();
    TestBed.inject(MatSnackBar).dismiss();
  });

  /** The form dialog appears a moment after the request: it is loaded on demand. */
  const form = (): Promise<MatDialogHarness> =>
    vi.waitFor(() => overlay.getHarness(MatDialogHarness), { timeout: 3000 });

  const question = (): Promise<MatDialogHarness> =>
    vi.waitFor(
      () => overlay.getHarness(MatDialogHarness.with({ selector: '[role=alertdialog]' })),
      {
        timeout: 3000,
      },
    );

  const snackbar = (): Promise<string> =>
    vi.waitFor(async () => (await overlay.getHarness(MatSnackBarHarness)).getMessage(), {
      timeout: 3000,
    });

  const button = (dialog: MatDialogHarness, text: string): Promise<MatButtonHarness> =>
    dialog.getHarness(MatButtonHarness.with({ text }));

  describe('openCreate', () => {
    it('opens the form for a new task, with the people the store knows', async () => {
      const result = service.openCreate();

      const dialog = await form();
      const assignee = await selectField(dialog, 'Assignee');
      await assignee.open();

      expect(await dialog.getText()).toContain('New task');
      expect(
        await Promise.all((await assignee.getOptions()).map((option) => option.getText())),
      ).toEqual(['John Doe', 'Sarah Smith', 'Mike Johnson']);
      // The select's own close() clicks the first backdrop it finds, which is the dialog's.
      await (await button(dialog, 'Cancel')).click();
      await result;
    });

    it('creates the task in the store, says so, and resolves with it', async () => {
      const result = service.openCreate();
      const dialog = await form();
      await fillTaskForm(dialog, {
        title: 'Write report',
        dueDate: '12/10/2026',
        assignee: 'Sarah Smith',
        status: 'In Progress',
      });

      await (await button(dialog, 'Create task')).click();

      const created = await result;
      expect(created?.id).toBe('task-new');
      expect(created?.title).toBe('Write report');
      expect(store.tasks().map((task) => task.id)).toContain('task-new');
      expect(gateway.calls.create).toHaveLength(1);
      expect(gateway.calls.create[0]).toMatchObject({
        title: 'Write report',
        status: 'in_progress',
        dueDate: '2026-12-10',
        assignee: SARAH,
      });
      expect(await snackbar()).toBe('Created “Write report”');
    });

    it('starts from the defaults it is given', async () => {
      const result = service.openCreate({ status: 'done' });

      const dialog = await form();

      expect(await (await selectField(dialog, 'Status')).getValueText()).toBe('Done');
      await (await button(dialog, 'Cancel')).click();
      await result;
    });

    it('resolves with nothing, and says nothing, when the form is cancelled', async () => {
      const result = service.openCreate();
      const dialog = await form();

      await (await button(dialog, 'Cancel')).click();

      await expect(result).resolves.toBeUndefined();
      expect(await overlay.getAllHarnesses(MatSnackBarHarness)).toHaveLength(0);
      expect(gateway.calls.create).toEqual([]);
    });

    it('keeps the form open and gives the reason when the server refuses', async () => {
      gateway.handlers.create = () => throwError(() => serverError);
      const result = service.openCreate();
      const dialog = await form();
      await fillTaskForm(dialog, {
        title: 'Write report',
        dueDate: '12/10/2026',
        assignee: 'Sarah Smith',
      });

      await (await button(dialog, 'Create task')).click();

      await vi.waitFor(() => {
        expect(document.querySelector('app-error-banner')?.textContent).toContain(
          'The task could not be saved. The server had a problem. Try again in a moment.',
        );
      });
      expect(store.tasks().map((task) => task.id)).not.toContain('task-new');
      expect(await (await textField(dialog, 'Title')).getValue()).toBe('Write report');
      await (await button(dialog, 'Cancel')).click();
      const discard = await question();
      await clickPlainButton(discard, 'Discard');
      await expect(result).resolves.toBeUndefined();
    });

    it('words a failure that is not an HTTP error in general terms', async () => {
      gateway.handlers.create = () => throwError(() => new Error('not an AppError'));
      const result = service.openCreate();
      const dialog = await form();
      await fillTaskForm(dialog, {
        title: 'Write report',
        dueDate: '12/10/2026',
        assignee: 'Sarah Smith',
      });

      await (await button(dialog, 'Create task')).click();

      await vi.waitFor(() => {
        expect(document.querySelector('app-error-banner')?.textContent).toContain(
          'The task could not be saved. Something went wrong.',
        );
      });
      void result;
    });

    it('succeeds when the person tries again after a failure', async () => {
      gateway.handlers.create = () => throwError(() => serverError);
      const result = service.openCreate();
      const dialog = await form();
      await fillTaskForm(dialog, {
        title: 'Write report',
        dueDate: '12/10/2026',
        assignee: 'Sarah Smith',
      });
      await (await button(dialog, 'Create task')).click();
      await vi.waitFor(() => expect(document.querySelector('app-error-banner')).not.toBeNull());

      gateway.handlers.create = new FakeTaskGateway().handlers.create;
      await (await button(dialog, 'Try again')).click();

      await expect(result).resolves.toMatchObject({ id: 'task-new' });
    });

    it('ignores a second request while a form is open', async () => {
      const first = service.openCreate();
      const dialog = await form();

      const second = await service.openCreate();

      expect(second).toBeUndefined();
      expect(await overlay.getAllHarnesses(MatDialogHarness)).toHaveLength(1);
      await (await button(dialog, 'Cancel')).click();
      await first;
    });

    it('opens again once the form was closed', async () => {
      const first = service.openCreate();
      await (await button(await form(), 'Cancel')).click();
      await first;

      const second = service.openCreate();
      const dialog = await form();

      expect(await dialog.getText()).toContain('New task');
      await (await button(dialog, 'Cancel')).click();
      await second;
    });

    it('is what the sidebar button gets with open()', async () => {
      service.open();

      const dialog = await form();

      expect(await dialog.getText()).toContain('New task');
      await (await button(dialog, 'Cancel')).click();
    });
  });

  describe('openEdit', () => {
    const task = makeTask({ id: 'task-2', title: 'Update documentation', status: 'todo' });

    beforeEach(() => {
      gateway.tasks.succeed([task]);
    });

    it('opens the form with the task as it is', async () => {
      const result = service.openEdit(task);

      const dialog = await form();

      expect(await dialog.getText()).toContain('Edit task');
      expect(await (await textField(dialog, 'Title')).getValue()).toBe('Update documentation');
      await (await button(dialog, 'Cancel')).click();
      await result;
    });

    it('saves the changes to that task, says so, and resolves with it', async () => {
      const result = service.openEdit(task);
      const dialog = await form();
      await fillTaskForm(dialog, { title: 'Update the documentation' });

      await (await button(dialog, 'Save changes')).click();

      const saved = await result;
      expect(saved?.title).toBe('Update the documentation');
      expect(gateway.calls.update.map((call) => call.id)).toEqual(['task-2']);
      expect(store.tasks()[0].title).toBe('Update the documentation');
      expect(await snackbar()).toBe('Saved “Update the documentation”');
    });

    it('moves the card to the bottom of its new column when the status changes', async () => {
      const result = service.openEdit(task);
      const dialog = await form();
      await fillTaskForm(dialog, { status: 'Done' });

      await (await button(dialog, 'Save changes')).click();

      expect((await result)?.status).toBe('done');
      expect(store.byStatus().done.map((candidate) => candidate.id)).toEqual(['task-2']);
    });

    it('gives the reason when the server refuses, and leaves the task alone', async () => {
      gateway.handlers.update = () => throwError(() => serverError);
      const result = service.openEdit(task);
      const dialog = await form();
      await fillTaskForm(dialog, { title: 'Update the documentation' });

      await (await button(dialog, 'Save changes')).click();

      await vi.waitFor(() => {
        expect(document.querySelector('app-error-banner')?.textContent).toContain(
          'The server had a problem.',
        );
      });
      expect(store.tasks()[0].title).toBe('Update documentation');
      void result;
    });
  });

  describe('confirmDelete', () => {
    const task = makeTask({ id: 'task-1', title: 'Prepare Q4 budget report' });

    it('asks, naming the task, and keeps it when the answer is no', async () => {
      const result = service.confirmDelete(task);

      const dialog = await question();
      expect(await dialog.getText()).toContain('Delete this task?');
      expect(await dialog.getText()).toContain(
        '“Prepare Q4 budget report” will be deleted for good.',
      );
      await clickPlainButton(dialog, 'Cancel');

      await expect(result).resolves.toBe(false);
      expect(gateway.calls.remove).toEqual([]);
      expect(store.tasks().map((candidate) => candidate.id)).toContain('task-1');
      expect(await overlay.getAllHarnesses(MatSnackBarHarness)).toHaveLength(0);
    });

    it('deletes the task and says so when the answer is yes', async () => {
      const result = service.confirmDelete(task);

      await clickPlainButton(await question(), 'Delete');

      await expect(result).resolves.toBe(true);
      expect(gateway.calls.remove).toEqual(['task-1']);
      expect(store.tasks().map((candidate) => candidate.id)).not.toContain('task-1');
      expect(await snackbar()).toBe('Deleted “Prepare Q4 budget report”');
    });

    it('puts the task back and reports the failure when the server refuses', async () => {
      gateway.handlers.remove = () => throwError(() => serverError);
      const result = service.confirmDelete(task);

      await clickPlainButton(await question(), 'Delete');

      await expect(result).resolves.toBe(false);
      expect(store.tasks().map((candidate) => candidate.id)).toContain('task-1');
      expect(await snackbar()).toBe(
        'Could not delete “Prepare Q4 budget report”. The server had a problem. Try again in a moment.',
      );
    });
  });
});
