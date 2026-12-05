import { HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatMenuHarness } from '@angular/material/menu/testing';
import { TranslocoService } from '@jsverse/transloco';

import { provideTasksTestTransloco } from '../../../../../testing/tasks-transloco';
import { makeTask } from '../../../../../testing/task-fixtures';
import { TaskStatus } from '../../domain/task';
import { TaskActionsMenu } from './task-actions-menu';

describe('TaskActionsMenu', () => {
  let fixture: ComponentFixture<TaskActionsMenu>;
  let loader: HarnessLoader;
  let calls: string[];

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideTasksTestTransloco()] });
    fixture = TestBed.createComponent(TaskActionsMenu);
    fixture.componentRef.setInput(
      'task',
      makeTask({ title: 'Fix the login bug', status: 'in_progress' }),
    );
    calls = [];
    fixture.componentInstance.edit.subscribe(() => calls.push('edit'));
    fixture.componentInstance.remove.subscribe(() => calls.push('remove'));
    fixture.componentInstance.move.subscribe((status: TaskStatus) => calls.push(`move:${status}`));
    loader = TestbedHarnessEnvironment.loader(fixture);
    await fixture.whenStable();
  });

  const openMenu = async (): Promise<MatMenuHarness> => {
    const menu = await loader.getHarness(MatMenuHarness);
    await menu.open();
    return menu;
  };

  it('names its button after the task, so a screen reader knows which menu it opens', async () => {
    const trigger = fixture.nativeElement.querySelector('button.trigger') as HTMLElement;

    expect(trigger.getAttribute('aria-label')).toBe('Actions for Fix the login bug');
  });

  it('offers Edit, Move to and Delete', async () => {
    const menu = await openMenu();

    const items = await menu.getItems();

    expect(items).toHaveLength(3);
    expect(await items[0].getText()).toContain('Edit');
    expect(await items[1].getText()).toContain('Move to');
    expect(await items[2].getText()).toContain('Delete');
    expect(await items[1].hasSubmenu()).toBe(true);
  });

  it('reports Edit', async () => {
    const menu = await openMenu();

    await menu.clickItem({ text: /Edit/ });

    expect(calls).toEqual(['edit']);
  });

  it('reports Delete without deleting anything itself', async () => {
    const menu = await openMenu();

    await menu.clickItem({ text: /Delete/ });

    expect(calls).toEqual(['remove']);
  });

  it('lists the three states under Move to, with the current one disabled', async () => {
    const menu = await openMenu();
    const moveTo = (await menu.getItems({ text: /Move to/ }))[0];
    await moveTo.click();

    const submenu = await moveTo.getSubmenu();
    const items = (await submenu?.getItems()) ?? [];

    expect(await Promise.all(items.map((item) => item.getText()))).toEqual([
      'To Do',
      'In Progress',
      'Done',
    ]);
    expect(await Promise.all(items.map((item) => item.isDisabled()))).toEqual([false, true, false]);
  });

  it('reports the state that was picked', async () => {
    const menu = await openMenu();

    await menu.clickItem({ text: /Move to/ }, { text: 'Done' });

    expect(calls).toEqual(['move:done']);
  });

  it('speaks Arabic when the language is Arabic', async () => {
    TestBed.inject(TranslocoService).setActiveLang('ar');
    await fixture.whenStable();
    const menu = await openMenu();

    const items = await menu.getItems();

    expect(await items[0].getText()).toContain('تعديل');
    expect(await items[1].getText()).toContain('نقل إلى');
    expect(await items[2].getText()).toContain('حذف');
  });
});
