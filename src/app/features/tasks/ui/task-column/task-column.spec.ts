import { CdkDropList } from '@angular/cdk/drag-drop';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { TranslocoService } from '@jsverse/transloco';

import { dropEvent } from '../../../../../testing/drop-events';
import { makeTask } from '../../../../../testing/task-fixtures';
import { provideTasksTestTransloco } from '../../../../../testing/tasks-transloco';
import { NOW } from '../../../../shared/utils/clock';
import { Task, TaskStatus } from '../../domain/task';
import { TaskCard } from '../task-card/task-card';
import { TaskColumn, TaskDrop, TaskMoveRequest } from './task-column';

/** Friday 4 December 2026, local noon. */
const TODAY = new Date(2026, 11, 4, 12, 0, 0);

const FIRST = makeTask({ id: 'a', title: 'First task' });
const SECOND = makeTask({ id: 'b', title: 'Second task' });

describe('TaskColumn', () => {
  let fixture: ComponentFixture<TaskColumn>;
  let host: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideTasksTestTransloco(), { provide: NOW, useValue: () => TODAY }],
    });
    fixture = TestBed.createComponent(TaskColumn);
    host = fixture.nativeElement;
  });

  async function render(
    status: TaskStatus,
    tasks: readonly Task[],
    overdueIds?: ReadonlySet<string>,
  ): Promise<void> {
    fixture.componentRef.setInput('status', status);
    fixture.componentRef.setInput('tasks', tasks);
    if (overdueIds) {
      fixture.componentRef.setInput('overdueIds', overdueIds);
    }
    await fixture.whenStable();
  }

  const text = (selector: string): string | undefined =>
    host.querySelector(selector)?.textContent?.replace(/\s+/g, ' ').trim();

  const cards = (): HTMLElement[] => [...host.querySelectorAll<HTMLElement>('app-task-card')];

  const cardAt = (index: number): TaskCard =>
    fixture.debugElement.queryAll(By.directive(TaskCard))[index].componentInstance;

  describe('header', () => {
    it.each([
      ['todo', 'To Do'],
      ['in_progress', 'In Progress'],
      ['done', 'Done'],
    ] as const)('names the %s column "%s"', async (status, name) => {
      await render(status, []);

      expect(text('.title')).toBe(name);
    });

    it('counts the cards', async () => {
      await render('todo', [FIRST, SECOND]);

      expect(text('.count')).toBe('2');
    });

    it('is a region named by its title', async () => {
      await render('todo', [FIRST]);

      const region = host.querySelector('section');
      const heading = host.querySelector('h2');

      expect(region?.getAttribute('aria-labelledby')).toBe(heading?.id);
      expect(heading?.id).toBeTruthy();
    });

    it('gives every column its own heading id', async () => {
      const other = TestBed.createComponent(TaskColumn);
      other.componentRef.setInput('status', 'done');
      other.componentRef.setInput('tasks', []);
      await render('todo', []);
      await other.whenStable();

      const ids = [host, other.nativeElement as HTMLElement].map(
        (element) => element.querySelector('h2')?.id,
      );

      expect(new Set(ids).size).toBe(2);
    });

    it('is written in Arabic after a language switch', async () => {
      await render('in_progress', [FIRST]);

      TestBed.inject(TranslocoService).setActiveLang('ar');
      await new Promise((resolve) => setTimeout(resolve));
      await fixture.whenStable();

      expect(text('.title')).toBe('قيد التنفيذ');
    });
  });

  describe('cards', () => {
    it('shows one card per task, in the order given', async () => {
      await render('todo', [SECOND, FIRST]);

      expect(
        cards().map((card) => card.querySelector('.title-button')?.textContent?.trim()),
      ).toEqual(['Second task', 'First task']);
    });

    it('is a list of the cards', async () => {
      await render('todo', [FIRST, SECOND]);

      const list = host.querySelector('ul');

      expect(list?.getAttribute('role')).toBe('list');
      expect(list?.querySelectorAll(':scope > li')).toHaveLength(2);
    });

    it('flags the overdue ones and only those', async () => {
      await render('todo', [FIRST, SECOND], new Set(['b']));

      expect(cards().map((card) => card.querySelector('.card--overdue') !== null)).toEqual([
        false,
        true,
      ]);
    });

    it('treats every card as on time when it is told nothing', async () => {
      await render('todo', [FIRST]);

      expect(host.querySelector('.card--overdue')).toBeNull();
    });

    it('does not show the empty state', async () => {
      await render('todo', [FIRST]);

      expect(host.querySelector('app-empty-state')).toBeNull();
    });
  });

  describe('when it is empty', () => {
    it('says there are no tasks and offers to add one', async () => {
      await render('in_progress', []);

      expect(text('app-empty-state .heading')).toBe('No tasks');
      expect(text('app-empty-state button')).toBe('+ Add task');
      expect(host.querySelector('ul')).toBeNull();
    });

    it('asks the owner to add a task when the button is pressed', async () => {
      const added = vi.fn();
      fixture.componentInstance.add.subscribe(added);
      await render('todo', []);

      host.querySelector<HTMLButtonElement>('app-empty-state button')?.click();

      expect(added).toHaveBeenCalledTimes(1);
    });

    it('is still a drop target, so a card can be dropped on it', async () => {
      await render('done', []);

      const list = fixture.debugElement.query(By.directive(CdkDropList));

      expect(list.injector.get(CdkDropList).data).toBe('done');
    });
  });

  describe('events', () => {
    it('hands a drop to the owner exactly as the CDK reported it', async () => {
      const dropped: TaskDrop[] = [];
      fixture.componentInstance.dropped.subscribe((event) => dropped.push(event));
      await render('done', [FIRST]);
      const event = dropEvent({
        task: SECOND,
        from: 'todo',
        to: 'done',
        previousIndex: 0,
        currentIndex: 1,
      });

      fixture.debugElement
        .query(By.directive(CdkDropList))
        .triggerEventHandler('cdkDropListDropped', event);

      expect(dropped).toEqual([event]);
      expect(dropped[0]).toBe(event);
    });

    it('carries the column status as the drop list data', async () => {
      await render('in_progress', [FIRST]);

      const list = fixture.debugElement.query(By.directive(CdkDropList));

      expect(list.injector.get(CdkDropList).data).toBe('in_progress');
    });

    it('reports which task a card asked to edit', async () => {
      const edited: Task[] = [];
      fixture.componentInstance.edit.subscribe((task) => edited.push(task));
      await render('todo', [FIRST, SECOND]);

      cardAt(1).edit.emit();

      expect(edited).toEqual([SECOND]);
    });

    it('reports which task a card asked to delete', async () => {
      const removed: Task[] = [];
      fixture.componentInstance.remove.subscribe((task) => removed.push(task));
      await render('todo', [FIRST, SECOND]);

      cardAt(0).remove.emit();

      expect(removed).toEqual([FIRST]);
    });

    it('reports which task a card asked to move, and where to', async () => {
      const moves: TaskMoveRequest[] = [];
      fixture.componentInstance.move.subscribe((request) => moves.push(request));
      await render('todo', [FIRST, SECOND]);

      cardAt(1).move.emit('done');

      expect(moves).toEqual([{ task: SECOND, status: 'done' }]);
    });
  });
});
