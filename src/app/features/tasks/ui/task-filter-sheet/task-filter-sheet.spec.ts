import { HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatBottomSheet, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { MatBottomSheetHarness } from '@angular/material/bottom-sheet/testing';
import { MatButtonHarness } from '@angular/material/button/testing';
import { MatSelectHarness } from '@angular/material/select/testing';
import { firstValueFrom } from 'rxjs';

import { provideNoMaterialAnimations } from '../../../../../testing/material-animations';
import { USERS } from '../../../../../testing/task-fixtures';
import { provideTasksTestTransloco } from '../../../../../testing/tasks-transloco';
import { TaskFilterSelection, TaskFilterSheet, TaskFilterSheetData } from './task-filter-sheet';

@Component({ template: '', changeDetection: ChangeDetectionStrategy.OnPush })
class Host {}

describe('TaskFilterSheet', () => {
  let fixture: ComponentFixture<Host>;
  let overlay: HarnessLoader;
  let ref: MatBottomSheetRef<TaskFilterSheet, TaskFilterSelection>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideTasksTestTransloco(), provideNoMaterialAnimations()],
    });
    fixture = TestBed.createComponent(Host);
    overlay = TestbedHarnessEnvironment.documentRootLoader(fixture);
  });

  /** Opens the sheet and returns what it is dismissed with. */
  async function open(
    data: Partial<TaskFilterSheetData> = {},
  ): Promise<{ result: Promise<TaskFilterSelection | undefined>; sheet: MatBottomSheetHarness }> {
    ref = TestBed.inject(MatBottomSheet).open<
      TaskFilterSheet,
      TaskFilterSheetData,
      TaskFilterSelection
    >(TaskFilterSheet, { data: { priority: null, assigneeId: null, users: USERS, ...data } });
    const result = firstValueFrom(ref.afterDismissed());
    const sheet = await overlay.getHarness(MatBottomSheetHarness);
    return { result, sheet };
  }

  const select = (
    sheet: HarnessLoader,
    field: 'priority' | 'assignee',
  ): Promise<MatSelectHarness> =>
    sheet.getHarness(MatSelectHarness.with({ selector: `.${field}` }));

  const button = (sheet: MatBottomSheetHarness, text: string): Promise<MatButtonHarness> =>
    sheet.getHarness(MatButtonHarness.with({ text }));

  it('is titled "Filters"', async () => {
    await open();

    expect(document.querySelector('app-task-filter-sheet .title')?.textContent).toBe('Filters');
    ref.dismiss();
  });

  it('starts from the filters in force', async () => {
    const { sheet } = await open({ priority: 'high', assigneeId: 'user-002' });

    expect(await (await select(sheet, 'priority')).getValueText()).toBe('High');
    expect(await (await select(sheet, 'assignee')).getValueText()).toBe('Sarah Smith');
    ref.dismiss();
  });

  it('shows "no filter" for a filter that is not set', async () => {
    const { sheet } = await open();

    expect(await (await select(sheet, 'priority')).getValueText()).toBe('All priorities');
    expect(await (await select(sheet, 'assignee')).getValueText()).toBe('All assignees');
    ref.dismiss();
  });

  it('offers every priority and every person', async () => {
    const { sheet } = await open();
    const priority = await select(sheet, 'priority');
    const assignee = await select(sheet, 'assignee');

    await priority.open();
    const priorities = await Promise.all((await priority.getOptions()).map((o) => o.getText()));
    await priority.close();
    await assignee.open();
    const people = await Promise.all((await assignee.getOptions()).map((o) => o.getText()));
    await assignee.close();

    expect(priorities).toEqual(['All priorities', 'High', 'Medium', 'Low']);
    expect(people).toEqual(['All assignees', 'John Doe', 'Sarah Smith', 'Mike Johnson']);
    ref.dismiss();
  });

  it('hands back the choices when Apply is pressed', async () => {
    const { result, sheet } = await open();

    await (await select(sheet, 'priority')).clickOptions({ text: 'Low' });
    await (await select(sheet, 'assignee')).clickOptions({ text: 'Mike Johnson' });
    await (await button(sheet, 'Apply')).click();

    await expect(result).resolves.toEqual({ priority: 'low', assigneeId: 'user-003' });
  });

  it('hands back "no filter" as null', async () => {
    const { result, sheet } = await open({ priority: 'medium', assigneeId: 'user-001' });

    await (await select(sheet, 'priority')).clickOptions({ text: 'All priorities' });
    await (await select(sheet, 'assignee')).clickOptions({ text: 'All assignees' });
    await (await button(sheet, 'Apply')).click();

    await expect(result).resolves.toEqual({ priority: null, assigneeId: null });
  });

  it('clears both choices on Reset without closing', async () => {
    const { result, sheet } = await open({ priority: 'high', assigneeId: 'user-002' });
    const settled = vi.fn();
    void result.then(settled);

    await (await button(sheet, 'Reset')).click();

    expect(await (await select(sheet, 'priority')).getValueText()).toBe('All priorities');
    expect(await (await select(sheet, 'assignee')).getValueText()).toBe('All assignees');
    expect(settled).not.toHaveBeenCalled();

    await (await button(sheet, 'Apply')).click();
    await expect(result).resolves.toEqual({ priority: null, assigneeId: null });
  });

  it('hands back nothing when it is closed without Apply', async () => {
    const { result, sheet } = await open({ priority: 'high' });

    await (await select(sheet, 'priority')).clickOptions({ text: 'Low' });
    await sheet.dismiss();

    await expect(result).resolves.toBeUndefined();
  });
});
