import { LiveAnnouncer } from '@angular/cdk/a11y';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { TranslocoService } from '@jsverse/transloco';

import { dropEvent, DropOptions } from '../../../../../testing/drop-events';
import { makeTask } from '../../../../../testing/task-fixtures';
import { provideTasksTestTransloco } from '../../../../../testing/tasks-transloco';
import { NOW } from '../../../../shared/utils/clock';
import { Task, TaskStatus } from '../../domain/task';
import { TasksByStatus } from '../../domain/task-order';
import { TaskColumn, TaskMoveRequest } from '../task-column/task-column';
import { TaskBoard, TaskPlacement } from './task-board';

/** Friday 4 December 2026, local noon. */
const TODAY = new Date(2026, 11, 4, 12, 0, 0);

const WRITE = makeTask({ id: 'write', title: 'Write report', status: 'todo' });
const REVIEW = makeTask({ id: 'review', title: 'Review report', status: 'todo' });
const BUILD = makeTask({ id: 'build', title: 'Build feature', status: 'in_progress' });

const BY_STATUS: TasksByStatus = {
  todo: [WRITE, REVIEW],
  in_progress: [BUILD],
  done: [],
};

describe('TaskBoard', () => {
  let fixture: ComponentFixture<TaskBoard>;
  let host: HTMLElement;
  let announce: ReturnType<typeof vi.spyOn>;
  let placements: TaskPlacement[];

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideTasksTestTransloco(), { provide: NOW, useValue: () => TODAY }],
    });
    announce = vi.spyOn(TestBed.inject(LiveAnnouncer), 'announce').mockResolvedValue();
    fixture = TestBed.createComponent(TaskBoard);
    host = fixture.nativeElement;
    placements = [];
    fixture.componentInstance.placed.subscribe((placement) => placements.push(placement));
  });

  async function render(tasksByStatus: TasksByStatus = BY_STATUS): Promise<void> {
    fixture.componentRef.setInput('tasksByStatus', tasksByStatus);
    await fixture.whenStable();
  }

  const columns = (): TaskColumn[] =>
    fixture.debugElement.queryAll(By.directive(TaskColumn)).map((item) => item.componentInstance);

  const columnElement = (status: TaskStatus): HTMLElement =>
    host.querySelector<HTMLElement>(`app-task-column [data-status="${status}"]`)!
      .parentElement as HTMLElement;

  /** Raises the drop the way the CDK would, on the column the card landed in. */
  function drop(options: DropOptions): void {
    const index = ['todo', 'in_progress', 'done'].indexOf(options.to);
    fixture.debugElement
      .queryAll(By.directive(TaskColumn))
      [index].triggerEventHandler('dropped', dropEvent(options));
  }

  describe('layout', () => {
    it('shows the three columns in workflow order', async () => {
      await render();

      expect(columns().map((column) => column.status())).toEqual(['todo', 'in_progress', 'done']);
    });

    it('is a group named "Task board"', async () => {
      await render();

      const board = host.querySelector('.board');

      expect(board?.getAttribute('role')).toBe('group');
      expect(board?.getAttribute('aria-label')).toBe('Task board');
    });

    it('gives each column its own cards', async () => {
      await render();

      expect(columns().map((column) => column.tasks().map((task) => task.id))).toEqual([
        ['write', 'review'],
        ['build'],
        [],
      ]);
    });

    it('passes the overdue ids down to the columns', async () => {
      fixture.componentRef.setInput('overdueIds', new Set(['build']));
      await render();

      expect(columns().every((column) => column.overdueIds().has('build'))).toBe(true);
    });

    it('shows every column on a phone unless one is picked', async () => {
      await render();

      expect(host.querySelectorAll('.column--off-phone')).toHaveLength(0);
    });

    it('hides the other columns on a phone when one is picked', async () => {
      fixture.componentRef.setInput('mobileColumn', 'in_progress');
      await render();

      const hidden = [...host.querySelectorAll('app-task-column')].map((column) =>
        column.classList.contains('column--off-phone'),
      );

      expect(hidden).toEqual([true, false, true]);
    });

    it('updates the columns when the tasks change', async () => {
      await render();

      await render({ todo: [], in_progress: [BUILD, WRITE], done: [REVIEW] });

      expect(columns().map((column) => column.tasks().map((task) => task.id))).toEqual([
        [],
        ['build', 'write'],
        ['review'],
      ]);
      expect(columnElement('done').querySelectorAll('app-task-card')).toHaveLength(1);
    });
  });

  describe('dropping a card', () => {
    beforeEach(async () => {
      await render();
    });

    it('reports a card dropped on another column, with its position there', () => {
      drop({ task: WRITE, from: 'todo', to: 'in_progress', previousIndex: 0, currentIndex: 1 });

      expect(placements).toEqual([{ taskId: 'write', status: 'in_progress', index: 1 }]);
    });

    it('reports a card dropped on an empty column at the top', () => {
      drop({ task: BUILD, from: 'in_progress', to: 'done', previousIndex: 0, currentIndex: 0 });

      expect(placements).toEqual([{ taskId: 'build', status: 'done', index: 0 }]);
    });

    it('reports a card moved to another place in its own column', () => {
      drop({ task: WRITE, from: 'todo', to: 'todo', previousIndex: 0, currentIndex: 1 });

      expect(placements).toEqual([{ taskId: 'write', status: 'todo', index: 1 }]);
    });

    it('ignores a card dropped back where it was', () => {
      drop({ task: REVIEW, from: 'todo', to: 'todo', previousIndex: 1, currentIndex: 1 });

      expect(placements).toEqual([]);
      expect(announce).not.toHaveBeenCalled();
    });

    it('reports a card dropped at the same index of another column', () => {
      drop({ task: WRITE, from: 'todo', to: 'in_progress', previousIndex: 0, currentIndex: 0 });

      expect(placements).toEqual([{ taskId: 'write', status: 'in_progress', index: 0 }]);
    });
  });

  describe('announcements', () => {
    beforeEach(async () => {
      await render();
    });

    it('tells a screen reader which column a card moved to', () => {
      drop({ task: WRITE, from: 'todo', to: 'done', previousIndex: 0, currentIndex: 0 });

      expect(announce).toHaveBeenCalledExactlyOnceWith('Moved Write report to Done', 'polite');
    });

    it('tells a screen reader the new position of a reordered card', () => {
      drop({ task: WRITE, from: 'todo', to: 'todo', previousIndex: 0, currentIndex: 1 });

      expect(announce).toHaveBeenCalledExactlyOnceWith(
        'Write report is now number 2 in To Do',
        'polite',
      );
    });

    it('announces in the language in use', () => {
      TestBed.inject(TranslocoService).setActiveLang('ar');

      drop({ task: WRITE, from: 'todo', to: 'done', previousIndex: 0, currentIndex: 0 });

      expect(announce).toHaveBeenCalledExactlyOnceWith('تم نقل Write report إلى مكتملة', 'polite');
    });
  });

  describe('forwarding what the columns report', () => {
    beforeEach(async () => {
      await render();
    });

    it('passes on an edit request', () => {
      const edited: Task[] = [];
      fixture.componentInstance.edit.subscribe((task) => edited.push(task));

      fixture.debugElement.queryAll(By.directive(TaskColumn))[0].triggerEventHandler('edit', WRITE);

      expect(edited).toEqual([WRITE]);
    });

    it('passes on a delete request', () => {
      const removed: Task[] = [];
      fixture.componentInstance.remove.subscribe((task) => removed.push(task));

      fixture.debugElement
        .queryAll(By.directive(TaskColumn))[1]
        .triggerEventHandler('remove', BUILD);

      expect(removed).toEqual([BUILD]);
    });

    it('passes on a request to move a task to another status', () => {
      const moves: TaskMoveRequest[] = [];
      fixture.componentInstance.move.subscribe((request) => moves.push(request));
      const request: TaskMoveRequest = { task: REVIEW, status: 'done' };

      fixture.debugElement
        .queryAll(By.directive(TaskColumn))[0]
        .triggerEventHandler('move', request);

      expect(moves).toEqual([request]);
    });

    it('says which column "+ Add task" was pressed in', () => {
      const added: TaskStatus[] = [];
      fixture.componentInstance.add.subscribe((status) => added.push(status));

      host.querySelectorAll<HTMLButtonElement>('app-empty-state button')[0].click();

      expect(added).toEqual(['done']);
    });
  });
});
