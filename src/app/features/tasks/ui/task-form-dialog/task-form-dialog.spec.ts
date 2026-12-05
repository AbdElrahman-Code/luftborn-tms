import { COMMA } from '@angular/cdk/keycodes';
import { HarnessLoader, TestKey } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatButtonHarness } from '@angular/material/button/testing';
import { MatChipGridHarness } from '@angular/material/chips/testing';
import { MatDatepickerInputHarness } from '@angular/material/datepicker/testing';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { MatDialogHarness } from '@angular/material/dialog/testing';
import { MatFormFieldHarness } from '@angular/material/form-field/testing';
import { MatInputHarness } from '@angular/material/input/testing';
import { MatSelectHarness } from '@angular/material/select/testing';
import { firstValueFrom } from 'rxjs';

import { provideNoMaterialAnimations } from '../../../../../testing/material-animations';
import { JOHN, makeTask, SARAH, USERS } from '../../../../../testing/task-fixtures';
import { provideTasksTestTransloco } from '../../../../../testing/tasks-transloco';
import { NOW } from '../../../../shared/utils/clock';
import { Assignee, Task, TaskDraft } from '../../domain/task';
import { TaskFormDialog, TaskFormDialogData, TaskSaveResult } from './task-form-dialog';

@Component({ template: '', changeDetection: ChangeDetectionStrategy.OnPush })
class Host {}

/** Friday 4 December 2026, local noon. */
const TODAY = new Date(2026, 11, 4, 12, 0, 0);

describe('TaskFormDialog', () => {
  let fixture: ComponentFixture<Host>;
  let overlay: HarnessLoader;
  let ref: MatDialogRef<TaskFormDialog, Task>;
  let closed: Promise<Task | undefined>;
  let save: ReturnType<typeof vi.fn<(draft: TaskDraft) => Promise<TaskSaveResult>>>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideTasksTestTransloco(),
        provideNoMaterialAnimations(),
        { provide: NOW, useValue: () => TODAY },
      ],
    });
    fixture = TestBed.createComponent(Host);
    overlay = TestbedHarnessEnvironment.documentRootLoader(fixture);
    save = vi.fn(async (draft: TaskDraft) => ({
      saved: true as const,
      task: makeTask({ ...draft, id: 'task-new' }),
    }));
  });

  afterEach(() => {
    TestBed.inject(MatDialog).closeAll();
  });

  async function open(data: Partial<TaskFormDialogData> = {}): Promise<MatDialogHarness> {
    ref = TestBed.inject(MatDialog).open<TaskFormDialog, TaskFormDialogData, Task>(TaskFormDialog, {
      data: { mode: 'create', users: USERS, save, ...data },
    });
    closed = firstValueFrom(ref.afterClosed());
    return overlay.getHarness(MatDialogHarness);
  }

  const field = (dialog: MatDialogHarness, label: string): Promise<MatFormFieldHarness> =>
    dialog.getHarness(MatFormFieldHarness.with({ floatingLabelText: new RegExp(`^${label}`) }));

  async function text(dialog: MatDialogHarness, label: string): Promise<MatInputHarness> {
    return (await field(dialog, label)).getControl(MatInputHarness) as Promise<MatInputHarness>;
  }

  async function select(dialog: MatDialogHarness, label: string): Promise<MatSelectHarness> {
    return (await field(dialog, label)).getControl(MatSelectHarness) as Promise<MatSelectHarness>;
  }

  async function date(dialog: MatDialogHarness, label: string): Promise<MatDatepickerInputHarness> {
    return (await field(dialog, label)).getControl(
      MatDatepickerInputHarness,
    ) as Promise<MatDatepickerInputHarness>;
  }

  async function tags(dialog: MatDialogHarness): Promise<MatChipGridHarness> {
    return (await field(dialog, 'Tags')).getControl(
      MatChipGridHarness,
    ) as Promise<MatChipGridHarness>;
  }

  const button = (dialog: MatDialogHarness, name: string): Promise<MatButtonHarness> =>
    dialog.getHarness(MatButtonHarness.with({ text: name }));

  const errorsOf = async (dialog: MatDialogHarness, label: string): Promise<string[]> =>
    (await field(dialog, label)).getTextErrors();

  /** Fills every required field with valid values. */
  async function fillValid(dialog: MatDialogHarness): Promise<void> {
    await (await text(dialog, 'Title')).setValue('Write report');
    await (await date(dialog, 'Due date')).setValue('12/10/2026');
    await (await select(dialog, 'Assignee')).clickOptions({ text: 'Sarah Smith' });
  }

  describe('creating a task', () => {
    it('is titled "New task" and offers "Create task"', async () => {
      const dialog = await open();

      expect(await dialog.getText()).toContain('New task');
      expect(await button(dialog, 'Create task')).toBeTruthy();
    });

    it('starts empty, at medium priority, in To Do', async () => {
      const dialog = await open();

      expect(await (await text(dialog, 'Title')).getValue()).toBe('');
      expect(await (await text(dialog, 'Description')).getValue()).toBe('');
      expect(await (await select(dialog, 'Priority')).getValueText()).toBe('Medium');
      expect(await (await select(dialog, 'Status')).getValueText()).toBe('To Do');
      expect(await (await date(dialog, 'Due date')).getValue()).toBe('');
      expect(await (await select(dialog, 'Assignee')).isEmpty()).toBe(true);
    });

    it('starts from the values it is given, such as the column "Add task" was pressed in', async () => {
      const dialog = await open({ initial: { status: 'done', priority: 'low' } });

      expect(await (await select(dialog, 'Status')).getValueText()).toBe('Done');
      expect(await (await select(dialog, 'Priority')).getValueText()).toBe('Low');
    });

    it('offers every person as an assignee', async () => {
      const dialog = await open();
      const assignee = await select(dialog, 'Assignee');

      await assignee.open();
      const names = await Promise.all((await assignee.getOptions()).map((o) => o.getText()));

      expect(names).toEqual(['John Doe', 'Sarah Smith', 'Mike Johnson']);
    });

    it('says what is missing, and saves nothing, when Create is pressed on an empty form', async () => {
      const dialog = await open();

      await (await button(dialog, 'Create task')).click();

      expect(await errorsOf(dialog, 'Title')).toEqual(['This field is required']);
      expect(await errorsOf(dialog, 'Due date')).toEqual(['This field is required']);
      expect(await errorsOf(dialog, 'Assignee')).toEqual(['This field is required']);
      expect(save).not.toHaveBeenCalled();
      expect(await dialog.getText()).toContain('New task');
    });

    it('puts the cursor on the first field that needs attention', async () => {
      const dialog = await open();

      await (await button(dialog, 'Create task')).click();

      expect(await (await text(dialog, 'Title')).isFocused()).toBe(true);
    });

    it('moves on to the next field that needs attention when the first is fine', async () => {
      const dialog = await open();
      await (await text(dialog, 'Title')).setValue('Write report');

      await (await button(dialog, 'Create task')).click();

      expect(await (await date(dialog, 'Due date')).isFocused()).toBe(true);
    });

    it('says a title of two letters is too short once the field is left', async () => {
      const dialog = await open();
      const title = await text(dialog, 'Title');

      await title.setValue('ab');
      await title.blur();

      expect(await errorsOf(dialog, 'Title')).toEqual(['Use at least 3 characters']);
    });

    it('says a title of spaces is blank', async () => {
      const dialog = await open();
      const title = await text(dialog, 'Title');

      await title.setValue('     ');
      await title.blur();

      expect(await errorsOf(dialog, 'Title')).toEqual(['It cannot be only spaces']);
    });

    it('says a title that is too long is too long', async () => {
      const dialog = await open();
      const title = await text(dialog, 'Title');

      await title.setValue('x'.repeat(121));
      await title.blur();

      expect(await errorsOf(dialog, 'Title')).toEqual(['Use at most 120 characters']);
    });

    it('does not complain about the title while it is being typed', async () => {
      const dialog = await open();

      await (await text(dialog, 'Title')).setValue('ab');

      expect(await errorsOf(dialog, 'Title')).toEqual([]);
    });

    it('refuses a due date in the past', async () => {
      const dialog = await open();
      const due = await date(dialog, 'Due date');

      await due.setValue('12/01/2026');
      await due.blur();

      expect(await errorsOf(dialog, 'Due date')).toEqual(['Pick today or a later date']);
    });

    it('accepts today as the due date', async () => {
      const dialog = await open();
      const due = await date(dialog, 'Due date');

      await due.setValue('12/04/2026');
      await due.blur();

      expect(await errorsOf(dialog, 'Due date')).toEqual([]);
    });

    it('refuses a date that is not a date', async () => {
      const dialog = await open();
      const due = await date(dialog, 'Due date');

      await due.setValue('someday');
      await due.blur();

      expect(await errorsOf(dialog, 'Due date')).toEqual(['Enter a valid date']);
    });

    it('refuses a description over a thousand characters', async () => {
      const dialog = await open();
      const description = await text(dialog, 'Description');

      await description.setValue('x'.repeat(1001));
      await description.blur();

      expect(await errorsOf(dialog, 'Description')).toEqual(['Use at most 1000 characters']);
    });

    it('saves the values, trimmed and typed as the store wants them, then closes with the task', async () => {
      const dialog = await open();
      await (await text(dialog, 'Title')).setValue('  Write report  ');
      await (await text(dialog, 'Description')).setValue(' Quarterly numbers ');
      await (await select(dialog, 'Priority')).clickOptions({ text: 'High' });
      await (await select(dialog, 'Status')).clickOptions({ text: 'In Progress' });
      await (await date(dialog, 'Due date')).setValue('12/10/2026');
      await (await select(dialog, 'Assignee')).clickOptions({ text: 'Sarah Smith' });
      const chips = await (await tags(dialog)).getInput();
      await chips?.setValue('finance');
      await chips?.sendSeparatorKey(TestKey.ENTER);

      await (await button(dialog, 'Create task')).click();

      expect(save).toHaveBeenCalledExactlyOnceWith({
        title: 'Write report',
        description: 'Quarterly numbers',
        priority: 'high',
        status: 'in_progress',
        dueDate: '2026-12-10',
        assignee: SARAH,
        tags: ['finance'],
      });
      const task = await closed;
      expect(task?.id).toBe('task-new');
      expect(await overlay.getAllHarnesses(MatDialogHarness)).toHaveLength(0);
    });

    it('saves the title that was typed even if the field was never left', async () => {
      const dialog = await open();
      await (await select(dialog, 'Assignee')).clickOptions({ text: 'John Doe' });
      await (await date(dialog, 'Due date')).setValue('12/10/2026');
      await (await text(dialog, 'Title')).setValue('Write report');

      // What pressing Enter in a field does in a browser: submit the form.
      document.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
      await fixture.whenStable();

      expect(save).toHaveBeenCalledTimes(1);
      expect(save.mock.calls[0][0].title).toBe('Write report');
    });
  });

  describe('editing a task', () => {
    const task = makeTask({
      title: 'Update documentation',
      description: 'Review the API docs',
      priority: 'low',
      status: 'in_progress',
      dueDate: '2026-12-01',
      assignee: SARAH,
      tags: ['Docs', 'API'],
    });

    const edit = (overrides: Partial<TaskFormDialogData> = {}): Promise<MatDialogHarness> =>
      open({ mode: 'edit', initial: task, ...overrides });

    it('is titled "Edit task" and offers "Save changes"', async () => {
      const dialog = await edit();

      expect(await dialog.getText()).toContain('Edit task');
      expect(await button(dialog, 'Save changes')).toBeTruthy();
    });

    it('shows the task as it is', async () => {
      const dialog = await edit();

      expect(await (await text(dialog, 'Title')).getValue()).toBe('Update documentation');
      expect(await (await text(dialog, 'Description')).getValue()).toBe('Review the API docs');
      expect(await (await select(dialog, 'Priority')).getValueText()).toBe('Low');
      expect(await (await select(dialog, 'Status')).getValueText()).toBe('In Progress');
      expect(await (await date(dialog, 'Due date')).getValue()).toBe('12/1/2026');
      expect(await (await select(dialog, 'Assignee')).getValueText()).toBe('Sarah Smith');
      const rows = await (await tags(dialog)).getRows();
      expect(await Promise.all(rows.map((row) => row.getText()))).toEqual(['Docs', 'API']);
    });

    it('saves an overdue task without making its owner pick a new date', async () => {
      const dialog = await edit();
      await (await text(dialog, 'Title')).setValue('Update the documentation');

      await (await button(dialog, 'Save changes')).click();

      expect(save).toHaveBeenCalledTimes(1);
      expect(save.mock.calls[0][0]).toMatchObject({
        title: 'Update the documentation',
        dueDate: '2026-12-01',
      });
    });

    it('refuses to move the date to another day in the past', async () => {
      const dialog = await edit();
      const due = await date(dialog, 'Due date');

      await due.setValue('11/30/2026');
      await due.blur();

      expect(await errorsOf(dialog, 'Due date')).toEqual(['Pick today or a later date']);
    });

    it('keeps an assignee who is no longer in the list', async () => {
      const gone: Assignee = {
        id: 'user-099',
        name: 'Dana Gone',
        avatar: 'DG',
        email: 'dana@company.com',
      };
      const dialog = await edit({ initial: { ...task, assignee: gone } });
      const assignee = await select(dialog, 'Assignee');

      expect(await assignee.getValueText()).toBe('Dana Gone');
      await (await button(dialog, 'Save changes')).click();

      expect(save.mock.calls[0][0].assignee).toEqual(gone);
    });

    it('lets the person change the assignee', async () => {
      const dialog = await edit();
      await (await select(dialog, 'Assignee')).clickOptions({ text: 'John Doe' });

      await (await button(dialog, 'Save changes')).click();

      expect(save.mock.calls[0][0].assignee).toEqual(JOHN);
    });
  });

  describe('tags', () => {
    async function addTag(dialog: MatDialogHarness, value: string): Promise<void> {
      const input = await (await tags(dialog)).getInput();
      await input?.setValue(value);
      await input?.sendSeparatorKey(TestKey.ENTER);
    }

    const tagNames = async (dialog: MatDialogHarness): Promise<string[]> =>
      Promise.all((await (await tags(dialog)).getRows()).map((row) => row.getText()));

    const tagsMessage = (): string | undefined =>
      document.querySelector('.tags-error')?.textContent?.trim();

    it('adds a tag on Enter and clears the field', async () => {
      const dialog = await open();

      await addTag(dialog, ' urgent ');

      expect(await tagNames(dialog)).toEqual(['urgent']);
      expect(await (await (await tags(dialog)).getInput())?.getValue()).toBe('');
    });

    it('adds a tag on a comma too', async () => {
      const dialog = await open();
      const input = await (await tags(dialog)).getInput();
      await input?.setValue('urgent');

      // The chip input reads `keyCode`, which the harness does not set for a typed character.
      document
        .querySelector('.tags-input')
        ?.dispatchEvent(new KeyboardEvent('keydown', { key: ',', keyCode: COMMA, bubbles: true }));

      expect(await tagNames(dialog)).toEqual(['urgent']);
    });

    it('adds the tag being typed when the field is left', async () => {
      const dialog = await open();
      const input = await (await tags(dialog)).getInput();

      await input?.setValue('urgent');
      await input?.blur();

      expect(await tagNames(dialog)).toEqual(['urgent']);
    });

    it('ignores an empty tag', async () => {
      const dialog = await open();

      await addTag(dialog, '   ');

      expect(await tagNames(dialog)).toEqual([]);
    });

    it('removes a tag with its remove button', async () => {
      const dialog = await open({ initial: { tags: ['one', 'two', 'three'] } });
      const rows = await (await tags(dialog)).getRows();

      await rows[1].remove();

      expect(await tagNames(dialog)).toEqual(['one', 'three']);
    });

    it('names the tag a remove button belongs to', async () => {
      const dialog = await open({ initial: { tags: ['one'] } });

      const remove = document.querySelector('[matChipRemove]');

      expect(remove?.getAttribute('aria-label')).toBe('Remove one');
      await dialog.close();
    });

    it('says a tag cannot be used twice', async () => {
      const dialog = await open();

      await addTag(dialog, 'urgent');
      await addTag(dialog, 'Urgent');

      expect(tagsMessage()).toBe('Each tag can be used only once');
    });

    it('says there can be at most five tags', async () => {
      const dialog = await open();

      for (const name of ['a', 'b', 'c', 'd', 'e', 'f']) {
        await addTag(dialog, name);
      }

      expect(tagsMessage()).toBe('Add at most 5 tags');
    });

    it('does not let an invalid set of tags be saved', async () => {
      const dialog = await open();
      await fillValid(dialog);
      await addTag(dialog, 'urgent');
      await addTag(dialog, 'urgent');

      await (await button(dialog, 'Create task')).click();

      expect(save).not.toHaveBeenCalled();
    });

    it('names the limits in a hint', async () => {
      const dialog = await open();

      expect(await (await field(dialog, 'Tags')).getTextHints()).toEqual(['Up to 5 tags']);
    });
  });

  describe('the description counter', () => {
    it('counts as the person types, before the field is left', async () => {
      const dialog = await open();

      await (await text(dialog, 'Description')).setValue('hello');

      expect(await (await field(dialog, 'Description')).getTextHints()).toEqual(['5 / 1,000']);
    });

    it('starts from the length of the existing description', async () => {
      const dialog = await open({ mode: 'edit', initial: { description: 'twelve chars' } });

      expect(await (await field(dialog, 'Description')).getTextHints()).toEqual(['12 / 1,000']);
    });
  });

  describe('while saving', () => {
    it('says so, ignores a second press, and cannot be cancelled', async () => {
      let finish!: (result: TaskSaveResult) => void;
      save.mockImplementation(() => new Promise<TaskSaveResult>((resolve) => (finish = resolve)));
      const dialog = await open();
      await fillValid(dialog);

      const create = await button(dialog, 'Create task');
      await create.click();
      const saving = await button(dialog, 'Saving…');
      await saving.click();

      expect(await saving.isDisabled()).toBe(true);
      expect(await (await saving.host()).getAttribute('aria-busy')).toBe('true');
      expect(await (await button(dialog, 'Cancel')).isDisabled()).toBe(true);
      expect(save).toHaveBeenCalledTimes(1);

      finish({ saved: true, task: makeTask({ id: 'task-new' }) });
      await expect(closed).resolves.toMatchObject({ id: 'task-new' });
    });
  });

  describe('when saving fails', () => {
    const failure: TaskSaveResult = {
      saved: false,
      reason: 'The server could not be reached. Check your connection.',
    };

    it('stays open and says why, in an alert', async () => {
      save.mockResolvedValue(failure);
      const dialog = await open();
      await fillValid(dialog);

      await (await button(dialog, 'Create task')).click();

      const alert = document.querySelector('app-error-banner');
      expect(alert?.getAttribute('role')).toBe('alert');
      expect(alert?.textContent).toContain(
        'The task could not be saved. The server could not be reached. Check your connection.',
      );
      expect(await dialog.getText()).toContain('New task');
    });

    it('keeps what was typed and can be tried again with the button', async () => {
      save.mockResolvedValueOnce(failure);
      const dialog = await open();
      await fillValid(dialog);
      await (await button(dialog, 'Create task')).click();

      expect(await (await text(dialog, 'Title')).getValue()).toBe('Write report');
      expect(await (await button(dialog, 'Create task')).isDisabled()).toBe(false);

      await (await button(dialog, 'Create task')).click();

      expect(save).toHaveBeenCalledTimes(2);
      await expect(closed).resolves.toMatchObject({ id: 'task-new' });
    });

    it('can be tried again with the banner button, which then clears the message', async () => {
      save.mockResolvedValueOnce(failure);
      const dialog = await open();
      await fillValid(dialog);
      await (await button(dialog, 'Create task')).click();

      await (await button(dialog, 'Try again')).click();

      expect(save).toHaveBeenCalledTimes(2);
      await closed;
      expect(document.querySelector('app-error-banner')).toBeNull();
    });
  });

  describe('closing', () => {
    it('closes at once, with nothing, when nothing was changed', async () => {
      const dialog = await open();

      await (await button(dialog, 'Cancel')).click();

      await expect(closed).resolves.toBeUndefined();
    });

    it('asks before throwing away edits, and stays open if told to keep editing', async () => {
      const dialog = await open();
      const title = await text(dialog, 'Title');
      await title.setValue('Half a thought');
      await title.blur();

      await (await button(dialog, 'Cancel')).click();
      const confirm = await overlay.getHarness(
        MatDialogHarness.with({ selector: '[role=alertdialog]' }),
      );

      expect(await confirm.getText()).toContain('Discard your changes?');
      await (await confirm.getHarness(MatButtonHarness.with({ text: 'Keep editing' }))).click();

      expect(await (await text(dialog, 'Title')).getValue()).toBe('Half a thought');
      expect(await overlay.getAllHarnesses(MatDialogHarness)).toHaveLength(1);
    });

    it('closes once the person agrees to discard', async () => {
      const dialog = await open();
      await (await text(dialog, 'Title')).setValue('Half a thought');

      await (await button(dialog, 'Cancel')).click();
      const confirm = await overlay.getHarness(
        MatDialogHarness.with({ selector: '[role=alertdialog]' }),
      );
      await (await confirm.getHarness(MatButtonHarness.with({ text: 'Discard' }))).click();

      await expect(closed).resolves.toBeUndefined();
    });

    it('counts text that has been typed but not yet left as an edit', async () => {
      const dialog = await open();
      await (await text(dialog, 'Description')).setValue('still typing');

      await (await button(dialog, 'Cancel')).click();

      expect(
        await overlay.getAllHarnesses(MatDialogHarness.with({ selector: '[role=alertdialog]' })),
      ).toHaveLength(1);
    });

    it('treats Escape like Cancel', async () => {
      const dialog = await open();
      await (await select(dialog, 'Priority')).clickOptions({ text: 'High' });

      await dialog.close();

      expect(
        await overlay.getAllHarnesses(MatDialogHarness.with({ selector: '[role=alertdialog]' })),
      ).toHaveLength(1);
    });

    it('closes on Escape when nothing was changed', async () => {
      const dialog = await open();

      await dialog.close();

      await expect(closed).resolves.toBeUndefined();
    });

    it('treats a click outside the dialog like Cancel', async () => {
      const dialog = await open();
      await (await select(dialog, 'Priority')).clickOptions({ text: 'High' });

      document.querySelector<HTMLElement>('.cdk-overlay-backdrop')?.click();
      await fixture.whenStable();

      expect(
        await overlay.getAllHarnesses(MatDialogHarness.with({ selector: '[role=alertdialog]' })),
      ).toHaveLength(1);
    });

    it('does not stack a second question while the first is open', async () => {
      const dialog = await open();
      await (await select(dialog, 'Priority')).clickOptions({ text: 'High' });

      document.querySelector<HTMLElement>('.cdk-overlay-backdrop')?.click();
      document.querySelector<HTMLElement>('.cdk-overlay-backdrop')?.click();
      await fixture.whenStable();

      expect(
        await overlay.getAllHarnesses(MatDialogHarness.with({ selector: '[role=alertdialog]' })),
      ).toHaveLength(1);
    });
  });
});
