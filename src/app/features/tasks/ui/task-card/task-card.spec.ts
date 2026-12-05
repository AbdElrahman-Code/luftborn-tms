import { HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatMenuHarness } from '@angular/material/menu/testing';
import { TranslocoService } from '@jsverse/transloco';

import { makeTask, SARAH } from '../../../../../testing/task-fixtures';
import { provideTasksTestTransloco } from '../../../../../testing/tasks-transloco';
import { NOW } from '../../../../shared/utils/clock';
import { Task } from '../../domain/task';
import { TaskCard } from './task-card';

/** Friday 4 December 2026, local noon: every relative date below is counted from here. */
const TODAY = new Date(2026, 11, 4, 12, 0, 0);

describe('TaskCard', () => {
  let fixture: ComponentFixture<TaskCard>;
  let loader: HarnessLoader;
  let host: HTMLElement;
  let calls: string[];

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideTasksTestTransloco(), { provide: NOW, useValue: () => TODAY }],
    });
    fixture = TestBed.createComponent(TaskCard);
    host = fixture.nativeElement;
    loader = TestbedHarnessEnvironment.loader(fixture);
    calls = [];
    fixture.componentInstance.edit.subscribe(() => calls.push('edit'));
    fixture.componentInstance.remove.subscribe(() => calls.push('remove'));
    fixture.componentInstance.move.subscribe((status) => calls.push(`move:${status}`));
  });

  async function render(
    task: Task,
    inputs: { overdue?: boolean; draggable?: boolean } = {},
  ): Promise<void> {
    fixture.componentRef.setInput('task', task);
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    await fixture.whenStable();
  }

  const text = (selector: string): string | undefined =>
    host.querySelector(selector)?.textContent?.replace(/\s+/g, ' ').trim();

  describe('content', () => {
    const task = makeTask({
      title: 'Prepare Q4 budget report',
      description: 'Compile and analyze financial data',
      priority: 'high',
      dueDate: '2026-12-06',
      tags: ['Finance', 'Reporting'],
      assignee: SARAH,
    });

    it('shows the priority, title, description and tags', async () => {
      await render(task);

      expect(text('app-priority-badge')).toBe('High');
      expect(text('.title')).toBe('Prepare Q4 budget report');
      expect(text('.description')).toBe('Compile and analyze financial data');
      expect(text('.tags')).toBe('Finance, Reporting');
    });

    it('gives the assignee as an avatar, "@FirstName", and the full name for screen readers', async () => {
      await render(task);

      expect(text('app-avatar')).toBe('SS');
      expect(text('.name')).toBe('@Sarah');
      expect(text('.visually-hidden')).toBe('Assignee: Sarah Smith');
      expect(host.querySelector('.name')?.getAttribute('aria-hidden')).toBe('true');
    });

    it('leaves out the description and the tags when there are none', async () => {
      await render(makeTask({ description: '', tags: [] }));

      expect(host.querySelector('.description')).toBeNull();
      expect(host.querySelector('.tags')).toBeNull();
    });

    it('is an article with the title as a heading', async () => {
      await render(task);

      expect(host.querySelector('article')).not.toBeNull();
      expect(host.querySelector('h3.title')).not.toBeNull();
    });
  });

  describe('the due line', () => {
    it.each([
      ['2026-12-04', 'Due today'],
      ['2026-12-05', 'Due tomorrow'],
      ['2026-12-06', 'Due in 2 days'],
      ['2026-12-11', 'Due in 1 week'],
      ['2026-12-20', 'Due in 16 days'],
    ])('says when a task due on %s is due: %s', async (dueDate, expected) => {
      await render(makeTask({ dueDate }), { overdue: false });

      expect(text('.due')).toContain(expected);
      expect(host.querySelector('.due mat-icon')?.textContent?.trim()).toBe('event');
    });

    it('says by how many days an overdue task is late', async () => {
      await render(makeTask({ dueDate: '2026-12-02' }), { overdue: true });

      expect(text('.due')).toContain('Overdue by 2 days');
      expect(host.querySelector('.due mat-icon')?.textContent?.trim()).toBe('warning');
    });

    it('says when a done task was completed', async () => {
      await render(
        makeTask({
          status: 'done',
          completedAt: new Date(2026, 11, 3, 9).toISOString(),
        }),
      );

      expect(text('.due')).toContain('Completed yesterday');
      expect(host.querySelector('.due mat-icon')?.textContent?.trim()).toBe('check_circle');
    });

    it('leaves the line out when the due date cannot be read', async () => {
      await render(makeTask({ dueDate: 'soon' }));

      expect(host.querySelector('.due')).toBeNull();
    });

    it('is worded in Arabic, with the plural form the count needs', async () => {
      TestBed.inject(TranslocoService).setActiveLang('ar');
      await render(makeTask({ dueDate: '2026-12-02' }), { overdue: true });

      expect(text('.due')).toContain('متأخرة بمقدار يومين');
    });
  });

  describe('overdue styling', () => {
    it('marks an overdue card so the pink fill and the stripe apply', async () => {
      await render(makeTask(), { overdue: true });

      expect(host.querySelector('.card')?.classList.contains('card--overdue')).toBe(true);
    });

    it('leaves a card that is not overdue plain', async () => {
      await render(makeTask(), { overdue: false });

      expect(host.querySelector('.card')?.classList.contains('card--overdue')).toBe(false);
    });

    it.each(['todo', 'in_progress', 'done'] as const)(
      'exposes the %s status, which picks the hover accent',
      async (status) => {
        await render(makeTask({ status }));

        expect(host.querySelector('.card')?.getAttribute('data-status')).toBe(status);
      },
    );
  });

  describe('the drag handle', () => {
    it('is an image with a translated description, because dragging has no keyboard form', async () => {
      await render(makeTask());

      const handle = host.querySelector('.handle');
      expect(handle?.getAttribute('role')).toBe('img');
      expect(handle?.getAttribute('aria-label')).toBe('Drag to move this task');
    });

    it('is left out where the card cannot be dragged', async () => {
      await render(makeTask(), { draggable: false });

      expect(host.querySelector('.handle')).toBeNull();
    });
  });

  describe('actions', () => {
    it('opens the editor from the title', async () => {
      await render(makeTask());

      (host.querySelector('.title-button') as HTMLButtonElement).click();

      expect(calls).toEqual(['edit']);
    });

    it('relays Edit, Move to and Delete from the menu', async () => {
      await render(makeTask({ status: 'todo' }));
      const menu = await loader.getHarness(MatMenuHarness);

      await menu.open();
      await menu.clickItem({ text: /Edit/ });
      await menu.open();
      await menu.clickItem({ text: /Move to/ }, { text: 'In Progress' });
      await menu.open();
      await menu.clickItem({ text: /Delete/ });

      expect(calls).toEqual(['edit', 'move:in_progress', 'remove']);
    });
  });
});
