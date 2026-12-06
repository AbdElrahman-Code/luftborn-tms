import { HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatBottomSheetHarness } from '@angular/material/bottom-sheet/testing';
import { MatButtonHarness } from '@angular/material/button/testing';
import { MatMenuHarness } from '@angular/material/menu/testing';
import { MatSelectHarness } from '@angular/material/select/testing';
import { TranslocoService } from '@jsverse/transloco';

import { ICONS } from '@shared/ui/icon/icons';
import { provideNoMaterialAnimations } from '@testing/material-animations';
import { USERS } from '@testing/task-fixtures';
import { provideTasksTestTransloco } from '@testing/tasks-transloco';
import { StatusFilter, TaskPriority } from '../../domain/task';
import { TaskFilterBar } from './task-filter-bar';

interface Inputs {
  status?: StatusFilter;
  priority?: TaskPriority | null;
  assigneeId?: string | null;
  hasActiveFilters?: boolean;
}

describe('TaskFilterBar', () => {
  let fixture: ComponentFixture<TaskFilterBar>;
  let loader: HarnessLoader;
  let overlay: HarnessLoader;
  let host: HTMLElement;
  let events: string[];

  // The filters sheet is loaded on demand. Loading it once up front keeps the first test that opens
  // it from paying for a cold import, which takes seconds on a busy machine, inside its own timeout.
  beforeAll(async () => {
    await import('../task-filter-sheet/task-filter-sheet');
  }, 30_000);

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideTasksTestTransloco(), provideNoMaterialAnimations()],
    });
    fixture = TestBed.createComponent(TaskFilterBar);
    host = fixture.nativeElement;
    loader = TestbedHarnessEnvironment.loader(fixture);
    overlay = TestbedHarnessEnvironment.documentRootLoader(fixture);
    events = [];
    const bar = fixture.componentInstance;
    bar.statusChange.subscribe((status) => events.push(`status:${status}`));
    bar.priorityChange.subscribe((priority) => events.push(`priority:${priority}`));
    bar.assigneeChange.subscribe((assignee) => events.push(`assignee:${assignee}`));
    bar.clear.subscribe(() => events.push('clear'));
    bar.newTask.subscribe(() => events.push('new'));
  });

  async function render(inputs: Inputs = {}): Promise<void> {
    const values = {
      status: 'all',
      priority: null,
      assigneeId: null,
      hasActiveFilters: false,
      users: USERS,
      ...inputs,
    };
    for (const [name, value] of Object.entries(values)) {
      fixture.componentRef.setInput(name, value);
    }
    await fixture.whenStable();
  }

  const chips = (): HTMLButtonElement[] => [...host.querySelectorAll<HTMLButtonElement>('.chip')];
  const chip = (name: string): HTMLButtonElement =>
    chips().find((candidate) => candidate.textContent?.trim() === name)!;
  const menu = (field: 'priority' | 'assignee'): Promise<MatMenuHarness> =>
    loader.getHarness(MatMenuHarness.with({ selector: `.${field}` }));
  const text = (selector: string): string | undefined =>
    host.querySelector(selector)?.textContent?.replace(/\s+/g, ' ').trim();

  async function optionsOf(harness: MatMenuHarness): Promise<string[]> {
    await harness.open();
    const options = await Promise.all((await harness.getItems()).map((item) => item.getText()));
    await harness.close();
    return options;
  }

  describe('status chips', () => {
    it('offers All, To Do, In Progress and Done in a group named for them', async () => {
      await render();

      expect(chips().map((c) => c.textContent?.trim())).toEqual([
        'All',
        'To Do',
        'In Progress',
        'Done',
      ]);
      const group = host.querySelector('[role="group"]');
      expect(group?.getAttribute('aria-label')).toBe('Filter by status');
    });

    it.each([
      ['all', 'All'],
      ['todo', 'To Do'],
      ['in_progress', 'In Progress'],
      ['done', 'Done'],
    ] as const)('marks only the chip of the %s status as pressed', async (status, name) => {
      await render({ status });

      expect(chips().filter((c) => c.getAttribute('aria-pressed') === 'true')).toEqual([
        chip(name),
      ]);
      expect(host.querySelectorAll('.chip--active')).toHaveLength(1);
      expect(chip(name).classList).toContain('chip--active');
    });

    it('reports the status of the chip pressed', async () => {
      await render();

      chip('In Progress').click();

      expect(events).toEqual(['status:in_progress']);
    });

    it('reports "all" when All is pressed', async () => {
      await render({ status: 'done' });

      chip('All').click();

      expect(events).toEqual(['status:all']);
    });

    it('says nothing when the chip already in force is pressed', async () => {
      await render({ status: 'todo' });

      chip('To Do').click();

      expect(events).toEqual([]);
    });

    it('follows the language', async () => {
      await render();

      TestBed.inject(TranslocoService).setActiveLang('ar');
      await new Promise((resolve) => setTimeout(resolve));
      await fixture.whenStable();

      expect(chips().map((c) => c.textContent?.trim())).toEqual([
        'الكل',
        'قيد الانتظار',
        'قيد التنفيذ',
        'مكتملة',
      ]);
    });
  });

  describe('priority dropdown', () => {
    it('is labelled "Priority" while no priority is chosen', async () => {
      await render();

      expect(text('.priority')).toBe(`Priority ${ICONS.caret}`);
      expect(host.querySelector('.priority')?.classList).not.toContain('dropdown--active');
    });

    it('names the chosen priority beside the label and stands out', async () => {
      await render({ priority: 'high' });

      expect(text('.priority')).toBe(`Priority High ${ICONS.caret}`);
      expect(host.querySelector('.priority')?.classList).toContain('dropdown--active');
    });

    it('lists "All priorities" and the three priorities', async () => {
      await render();

      expect(await optionsOf(await menu('priority'))).toEqual([
        'All priorities',
        'High',
        'Medium',
        'Low',
      ]);
    });

    it('reports the priority picked', async () => {
      await render();

      await (await menu('priority')).clickItem({ text: 'Medium' });

      expect(events).toEqual(['priority:medium']);
    });

    it('reports null when "All priorities" is picked', async () => {
      await render({ priority: 'low' });

      await (await menu('priority')).clickItem({ text: 'All priorities' });

      expect(events).toEqual(['priority:null']);
    });

    it('is named "Priority" for assistive technology', async () => {
      await render();

      expect(host.querySelector('.priority')?.getAttribute('aria-label')).toBe('Priority');
    });
  });

  describe('assignee dropdown', () => {
    it('is labelled "Assignee" while nobody is chosen', async () => {
      await render();

      expect(text('.assignee')).toBe(`Assignee ${ICONS.caret}`);
      expect(host.querySelector('.assignee')?.classList).not.toContain('dropdown--active');
    });

    it('names the chosen person beside the label and stands out', async () => {
      await render({ assigneeId: 'user-002' });

      expect(text('.assignee')).toBe(`Assignee Sarah Smith ${ICONS.caret}`);
      expect(host.querySelector('.assignee')?.classList).toContain('dropdown--active');
    });

    it('lists "All assignees" and everyone', async () => {
      await render();

      expect(await optionsOf(await menu('assignee'))).toEqual([
        'All assignees',
        'John Doe',
        'Sarah Smith',
        'Mike Johnson',
      ]);
    });

    it('reports the id of the person picked', async () => {
      await render();

      await (await menu('assignee')).clickItem({ text: 'Mike Johnson' });

      expect(events).toEqual(['assignee:user-003']);
    });

    it('reports null when "All assignees" is picked', async () => {
      await render({ assigneeId: 'user-001' });

      await (await menu('assignee')).clickItem({ text: 'All assignees' });

      expect(events).toEqual(['assignee:null']);
    });

    it('shows only the label when the chosen person is not in the list', async () => {
      await render({ assigneeId: 'nobody' });

      expect(text('.assignee')).toBe(`Assignee ${ICONS.caret}`);
    });
  });

  describe('clear filters', () => {
    it('is not offered while nothing narrows the list', async () => {
      await render();

      expect(host.querySelector('.clear')).toBeNull();
    });

    it('is offered, and reported, while something does', async () => {
      await render({ hasActiveFilters: true });

      const clear = host.querySelector<HTMLButtonElement>('.clear');
      expect(clear?.textContent?.trim()).toBe('Clear filters');
      clear?.click();

      expect(events).toEqual(['clear']);
    });
  });

  describe('new task', () => {
    it('is reported when "+ New Task" is pressed', async () => {
      await render();

      const button = host.querySelector<HTMLButtonElement>('.new-task');
      expect(button?.textContent?.trim()).toBe('+ New Task');
      button?.click();

      expect(events).toEqual(['new']);
    });

    it('is reported when the floating button is pressed', async () => {
      await render();

      host.querySelector<HTMLButtonElement>('.fab')?.click();

      expect(events).toEqual(['new']);
    });

    it('has a floating button that is named, since it shows only an icon', async () => {
      await render();

      expect(host.querySelector('.fab')?.getAttribute('aria-label')).toBe('New task');
    });
  });

  describe('filters button (phones)', () => {
    const trigger = (): HTMLButtonElement => host.querySelector('.sheet-trigger')!;

    it('is plain while neither Priority nor Assignee is set', async () => {
      await render({ status: 'done', hasActiveFilters: true });

      expect(text('.sheet-trigger')).toBe('Filters');
      expect(trigger().getAttribute('aria-label')).toBeNull();
      expect(host.querySelector('.count')).toBeNull();
    });

    it('counts the filters it holds and says so to screen readers', async () => {
      await render({ priority: 'high', assigneeId: 'user-001' });

      expect(text('.count')).toBe('2');
      expect(trigger().getAttribute('aria-label')).toBe('Filters (2 active)');
    });

    it('counts one filter', async () => {
      await render({ priority: 'low' });

      expect(text('.count')).toBe('1');
      expect(trigger().getAttribute('aria-label')).toBe('Filters (1 active)');
    });

    it('writes the count the way the active language writes numbers', async () => {
      TestBed.inject(TranslocoService).setActiveLang('ar');
      await render({ priority: 'high', assigneeId: 'user-001' });

      // Whether Arabic gets Arabic-Indic or Latin digits depends on the engine's locale data.
      expect(text('.count')).toBe(new Intl.NumberFormat('ar').format(2));
    });

    describe('sheet', () => {
      async function openSheet(): Promise<MatBottomSheetHarness> {
        trigger().click();
        // The sheet is loaded on demand, so it appears a moment after the press.
        return vi.waitFor(() => overlay.getHarness(MatBottomSheetHarness), { timeout: 3000 });
      }

      it('opens with the filters in force', async () => {
        await render({ priority: 'high', assigneeId: 'user-002' });

        const sheet = await openSheet();

        expect(await sheet.getAriaLabel()).toBe('Filters');
        expect(
          await (
            await sheet.getHarness(MatSelectHarness.with({ selector: '.priority' }))
          ).getValueText(),
        ).toBe('High');
        await sheet.dismiss();
      });

      it('reports what Apply chose, and only what changed', async () => {
        await render({ priority: 'high' });

        const sheet = await openSheet();
        await (
          await sheet.getHarness(MatSelectHarness.with({ selector: '.assignee' }))
        ).clickOptions({ text: 'Mike Johnson' });
        await (await sheet.getHarness(MatButtonHarness.with({ text: 'Apply' }))).click();
        await vi.waitFor(() => expect(events).not.toEqual([]));

        expect(events).toEqual(['assignee:user-003']);
      });

      it('reports a cleared filter as null', async () => {
        await render({ priority: 'high', assigneeId: 'user-001' });

        const sheet = await openSheet();
        await (await sheet.getHarness(MatButtonHarness.with({ text: 'Reset' }))).click();
        await (await sheet.getHarness(MatButtonHarness.with({ text: 'Apply' }))).click();
        await vi.waitFor(() => expect(events).toHaveLength(2));

        expect(events).toEqual(['priority:null', 'assignee:null']);
      });

      it('reports nothing when it is closed without Apply', async () => {
        await render({ priority: 'high' });

        const sheet = await openSheet();
        await (
          await sheet.getHarness(MatSelectHarness.with({ selector: '.priority' }))
        ).clickOptions({ text: 'Low' });
        await sheet.dismiss();
        await new Promise((resolve) => setTimeout(resolve, 50));

        expect(events).toEqual([]);
      });
    });
  });
});
