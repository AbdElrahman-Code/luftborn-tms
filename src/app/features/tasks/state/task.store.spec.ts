import { TestBed } from '@angular/core/testing';
import { Injectable, Provider } from '@angular/core';
import { Subject, throwError } from 'rxjs';

import { FakeTaskGateway, provideFakeTaskGateway } from '@testing/fake-task-gateway';
import { draftOf, JOHN, makeTask, makeTasks, MIKE, SARAH, USERS } from '@testing/task-fixtures';
import { AppError } from '@core/http/app-error';
import { DemoData } from '@core/state/demo-data';
import { SEARCH_DEBOUNCE_MS, SearchStore } from '@core/state/search.store';
import { NOW } from '@shared/utils/clock';
import { isOverdue } from '../domain/task-rules';
import { TaskGateway } from '../data/task-gateway';
import { Task, TaskDraft } from '../domain/task';
import { ORDER_STORAGE_KEY } from './order-storage';
import { TaskEventsService } from './task-events.service';
import { TaskNotifier } from './task-notifier';
import { TaskStore } from './task.store';

/** A demo backend that has nothing to restore: only the reset's notification matters here. */
@Injectable()
class FakeDemoData extends DemoData {
  protected override restore(): void {
    // Nothing to restore.
  }
}

const serverError = new AppError({
  kind: 'server',
  status: 500,
  message: 'boom',
  url: 'api/tasks',
});

describe('TaskStore', () => {
  const notifier = { show: vi.fn(), showError: vi.fn() };
  let gateway: FakeTaskGateway;
  let store: TaskStore;
  let events: TaskEventsService;

  function configure(providers: Provider[] = []): void {
    TestBed.configureTestingModule({
      providers: [
        provideFakeTaskGateway(),
        { provide: TaskNotifier, useValue: notifier },
        { provide: DemoData, useClass: FakeDemoData },
        ...providers,
      ],
    });
    gateway = TestBed.inject(TaskGateway) as FakeTaskGateway;
    gateway.tasks.succeed(makeTasks());
    gateway.users.succeed(USERS);
    // The log starts with the history of the loaded tasks. These tests are about what the store
    // records, so let that arrive and put it aside; it does not come back. It happens before the
    // store exists on purpose: the tick would also flush the search box's debounce, which a test
    // below wants to schedule on its own fake timers.
    events = TestBed.inject(TaskEventsService);
    TestBed.tick();
    events.clear();
    store = TestBed.inject(TaskStore);
  }

  function setup(): void {
    configure();
  }

  const ids = (tasks: readonly Task[]): string[] => tasks.map((task) => task.id);
  const taskById = (id: string): Task | undefined => store.tasks().find((task) => task.id === id);
  const storedOrder = (): unknown => JSON.parse(localStorage.getItem(ORDER_STORAGE_KEY) ?? 'null');

  beforeEach(() => {
    localStorage.clear();
    notifier.show.mockReset();
    notifier.showError.mockReset();
  });

  afterEach(() => vi.restoreAllMocks());

  describe('loading state', () => {
    beforeEach(setup);

    it('exposes what the gateway holds', () => {
      expect(ids(store.tasks())).toEqual(ids(makeTasks()));
      expect(store.users()).toEqual(USERS);
      expect(store.loading()).toBe(false);
      expect(store.error()).toBeUndefined();
    });

    it('is loading only while a request runs with nothing to show yet', () => {
      gateway.tasks.startLoading();
      expect(store.loading()).toBe(true);

      gateway.tasks.succeed(makeTasks());
      expect(store.loading()).toBe(false);

      // A background refresh keeps the data on screen, so it is not "loading".
      gateway.tasks.isLoading.set(true);
      expect(store.loading()).toBe(false);
    });

    it('has the people loading apart from the tasks, in the same way', () => {
      expect(store.usersLoading()).toBe(false);

      gateway.users.startLoading();
      expect(store.usersLoading()).toBe(true);

      gateway.users.succeed(USERS);
      expect(store.usersLoading()).toBe(false);

      // A background refresh keeps the people on screen, so it is not "loading" either.
      gateway.users.isLoading.set(true);
      expect(store.usersLoading()).toBe(false);

      // A retry after a failure has nothing to show yet, so it is.
      gateway.users.fail(new Error('offline'));
      gateway.users.isLoading.set(true);
      expect(store.usersLoading()).toBe(true);
    });

    it('does not make the board wait for the people, nor the people for the tasks', () => {
      gateway.users.startLoading();
      expect(store.loading()).toBe(false);

      gateway.users.succeed(USERS);
      gateway.tasks.startLoading();
      expect(store.usersLoading()).toBe(false);
    });

    it.each(['tasks', 'users'] as const)('surfaces a failure of the %s request', (which) => {
      const error = new Error('offline');

      gateway[which].fail(error);

      expect(store.error()).toBe(error);
    });

    it('hides the previous error while a retry is under way', () => {
      gateway.tasks.fail(new Error('offline'));
      expect(store.error()).toBeDefined();

      gateway.tasks.isLoading.set(true);

      expect(store.loading()).toBe(true);
      expect(store.error()).toBeUndefined();
    });

    it('reloads tasks, users and statistics', () => {
      store.reload();

      expect([gateway.tasks.reloads, gateway.users.reloads, gateway.statistics.reloads]).toEqual([
        1, 1, 1,
      ]);
    });

    it('replaces optimistic edits with the next list from the server', async () => {
      const pending = new Subject<Task>();
      gateway.handlers.patchStatus = () => pending;
      const move = store.moveTo('task-1', 'done');
      expect(taskById('task-1')?.status).toBe('done');

      gateway.tasks.value.set(makeTasks().filter((task) => task.id !== 'task-2'));

      expect(ids(store.tasks())).not.toContain('task-2');
      expect(taskById('task-1')?.status).toBe('todo');
      pending.next(makeTask({ id: 'task-1', status: 'done' }));
      pending.complete();
      await move;
    });
  });

  describe('filters', () => {
    beforeEach(() => {
      setup();
      gateway.tasks.succeed([
        ...makeTasks(),
        makeTask({
          id: 'task-7',
          title: 'Résumé review',
          description: 'Naïve CV screening for the Zoë cohort',
          priority: 'low',
          assignee: MIKE,
        }),
      ]);
    });

    it('starts unfiltered', () => {
      expect(store.status()).toBe('all');
      expect(store.priority()).toBeNull();
      expect(store.assigneeId()).toBeNull();
      expect(store.query()).toBe('');
      expect(store.hasActiveFilters()).toBe(false);
      expect(store.filteredTasks()).toHaveLength(7);
    });

    it('filters by status', () => {
      store.setStatus('in_progress');

      expect(ids(store.filteredTasks())).toEqual(['task-3', 'task-4']);
      expect(store.hasActiveFilters()).toBe(true);
    });

    it('filters by priority', () => {
      store.setPriority('low');

      expect(ids(store.filteredTasks())).toEqual(['task-4', 'task-7']);
    });

    it('filters by assignee', () => {
      store.setAssignee(SARAH.id);

      expect(ids(store.filteredTasks())).toEqual(['task-2', 'task-5']);
    });

    it('combines every filter with AND', () => {
      store.setStatus('done');
      store.setPriority('high');
      store.setAssignee(SARAH.id);
      store.setQuery('login');

      expect(ids(store.filteredTasks())).toEqual(['task-5']);
    });

    it('searches titles and descriptions', () => {
      store.setQuery('authentication');
      expect(ids(store.filteredTasks())).toEqual(['task-3']);

      store.setQuery('api docs');
      expect(ids(store.filteredTasks())).toEqual(['task-2']);
    });

    it('ignores case', () => {
      store.setQuery('PREPARE q4');

      expect(ids(store.filteredTasks())).toEqual(['task-1']);
    });

    it.each([
      ['resume', 'accents in the data'],
      ['RÉSUMÉ', 'accents in the query'],
      ['naive', 'a diaeresis in the description'],
      ['zoe', 'a diaeresis on the last letter'],
    ])('finds "%s" despite diacritics (%s)', (query) => {
      store.setQuery(query);

      expect(ids(store.filteredTasks())).toEqual(['task-7']);
    });

    it('matches several words in any order', () => {
      store.setQuery('queries database');

      expect(ids(store.filteredTasks())).toEqual(['task-4']);
    });

    it('treats a blank query as no query', () => {
      store.setQuery('   ');

      expect(store.filteredTasks()).toHaveLength(7);
      expect(store.hasActiveFilters()).toBe(false);
    });

    it('clears every filter, the search text included', () => {
      store.setStatus('done');
      store.setPriority('low');
      store.setAssignee(MIKE.id);
      store.setQuery('x');

      store.clearFilters();

      expect(store.filters()).toEqual({
        status: 'all',
        priority: null,
        assigneeId: null,
        query: '',
      });
      expect(store.filteredTasks()).toHaveLength(7);
    });

    describe('and the header search', () => {
      afterEach(() => vi.useRealTimers());

      it('filters by what is typed in the header, once typing has paused', () => {
        vi.useFakeTimers();
        const search = TestBed.inject(SearchStore);

        search.query.set('authentication');
        TestBed.tick();
        expect(store.filteredTasks()).toHaveLength(7);

        vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS);
        expect(store.query()).toBe('authentication');
        expect(ids(store.filteredTasks())).toEqual(['task-3']);
        expect(store.hasActiveFilters()).toBe(true);
      });

      it('writes its query into the header search box, so the two never disagree', () => {
        store.setQuery('login');

        expect(TestBed.inject(SearchStore).query()).toBe('login');
      });

      it('empties the header search box when the filters are cleared', () => {
        const search = TestBed.inject(SearchStore);
        search.set('authentication');
        expect(ids(store.filteredTasks())).toEqual(['task-3']);

        store.clearFilters();

        expect(search.query()).toBe('');
        expect(store.query()).toBe('');
        expect(store.filteredTasks()).toHaveLength(7);
      });
    });
  });

  describe('derived data', () => {
    beforeEach(setup);

    it('groups the filtered tasks by status, keeping API order', () => {
      const { todo, in_progress, done } = store.byStatus();

      expect(ids(todo)).toEqual(['task-1', 'task-2']);
      expect(ids(in_progress)).toEqual(['task-3', 'task-4']);
      expect(ids(done)).toEqual(['task-5', 'task-6']);
    });

    it('counts the filtered tasks per status', () => {
      store.setPriority('high');

      expect(store.counts()).toEqual({ all: 3, todo: 1, in_progress: 1, done: 1 });
    });

    it('computes the statistics over every task, whatever the filters say', () => {
      // The overdue rule is the user's to write, so expect whatever it says rather than a number.
      const overdue = makeTasks().filter((task) => isOverdue(task, new Date())).length;
      store.setStatus('done');

      expect(store.stats()).toEqual({ total: 6, completed: 2, inProgress: 2, overdue });
    });

    it('lists the overdue tasks by id, whatever the filters say', () => {
      const expected = makeTasks()
        .filter((task) => isOverdue(task, new Date()))
        .map((task) => task.id);
      store.setStatus('done');

      expect([...store.overdueIds()]).toEqual(expected);
      expect(store.overdueIds().size).toBe(store.stats().overdue);
    });
  });

  describe('moveTo', () => {
    beforeEach(setup);

    it('changes the status at once, then tells the server', async () => {
      const pending = new Subject<Task>();
      gateway.handlers.patchStatus = () => pending;

      const result = store.moveTo('task-1', 'in_progress');

      expect(ids(store.byStatus().in_progress)).toContain('task-1');
      expect(gateway.calls.patchStatus).toEqual([
        { id: 'task-1', patch: { status: 'in_progress', completedAt: null } },
      ]);
      pending.next(makeTask({ id: 'task-1', status: 'in_progress' }));
      pending.complete();
      await expect(result).resolves.toBe(true);
    });

    it('records a moved event once the server has confirmed', async () => {
      await store.moveTo('task-1', 'in_progress');

      expect(events.events()).toMatchObject([
        {
          type: 'moved',
          taskId: 'task-1',
          title: 'Prepare Q4 budget report',
          from: 'todo',
          to: 'in_progress',
        },
      ]);
    });

    it('sets completedAt when a task enters done and clears it when it leaves', async () => {
      vi.useFakeTimers({ now: new Date('2026-12-04T10:30:00.000Z'), toFake: ['Date'] });
      try {
        await store.moveTo('task-1', 'done');
        expect(taskById('task-1')?.completedAt).toBe('2026-12-04T10:30:00.000Z');
        expect(gateway.calls.patchStatus[0].patch).toEqual({
          status: 'done',
          completedAt: '2026-12-04T10:30:00.000Z',
        });

        await store.moveTo('task-5', 'todo');
        expect(taskById('task-5')).not.toHaveProperty('completedAt');
        expect(gateway.calls.patchStatus[1].patch).toEqual({ status: 'todo', completedAt: null });
      } finally {
        vi.useRealTimers();
      }
    });

    it('puts the card at the requested position of the target column', async () => {
      await store.moveTo('task-1', 'in_progress', 1);

      expect(ids(store.byStatus().in_progress)).toEqual(['task-3', 'task-1', 'task-4']);
    });

    it('appends to the column when no position is given', async () => {
      await store.moveTo('task-1', 'in_progress');

      expect(ids(store.byStatus().in_progress)).toEqual(['task-3', 'task-4', 'task-1']);
    });

    it('reorders inside a column without calling the server', async () => {
      await expect(store.moveTo('task-1', 'todo', 1)).resolves.toBe(true);

      expect(ids(store.byStatus().todo)).toEqual(['task-2', 'task-1']);
      expect(gateway.calls.patchStatus).toEqual([]);
      expect(events.events()).toEqual([]);
    });

    it('reads the position among the visible cards when a filter hides some', async () => {
      gateway.tasks.succeed([
        makeTask({ id: 'task-1', title: 'A', priority: 'low' }),
        makeTask({ id: 'task-3', title: 'C', status: 'in_progress', priority: 'high' }),
        makeTask({ id: 'task-4', title: 'D', status: 'in_progress', priority: 'low' }),
        makeTask({ id: 'task-8', title: 'E', status: 'in_progress', priority: 'low' }),
      ]);
      store.setPriority('low');

      // The column shows [D, E]; position 1 is between them, past the hidden C.
      await store.moveTo('task-1', 'in_progress', 1);
      store.clearFilters();

      expect(ids(store.byStatus().in_progress)).toEqual(['task-3', 'task-4', 'task-1', 'task-8']);
    });

    it('persists the order to localStorage', async () => {
      await store.moveTo('task-2', 'todo', 0);

      expect(storedOrder()).toEqual({
        todo: ['task-2', 'task-1'],
        in_progress: ['task-3', 'task-4'],
        done: ['task-5', 'task-6'],
      });
    });

    it('restores the persisted order when the store is created', () => {
      localStorage.setItem(
        ORDER_STORAGE_KEY,
        JSON.stringify({ todo: ['task-2', 'task-1'], in_progress: [], done: ['task-6'] }),
      );
      TestBed.resetTestingModule();
      setup();

      expect(ids(store.byStatus().todo)).toEqual(['task-2', 'task-1']);
      expect(ids(store.byStatus().done)).toEqual(['task-6', 'task-5']);
    });

    it('survives a corrupt persisted order', () => {
      localStorage.setItem(ORDER_STORAGE_KEY, '{not json');
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      TestBed.resetTestingModule();
      setup();

      expect(ids(store.byStatus().todo)).toEqual(['task-1', 'task-2']);
      expect(warn).toHaveBeenCalled();
    });

    it('does nothing for an unknown task', async () => {
      await expect(store.moveTo('nope', 'done')).resolves.toBe(false);

      expect(gateway.calls.patchStatus).toEqual([]);
    });

    describe('when the server refuses', () => {
      beforeEach(() => {
        gateway.handlers.patchStatus = () => throwError(() => serverError);
      });

      it('puts the card back where it was and says so', async () => {
        const result = await store.moveTo('task-1', 'done', 0);

        expect(result).toBe(false);
        expect(ids(store.byStatus().todo)).toEqual(['task-1', 'task-2']);
        expect(ids(store.byStatus().done)).toEqual(['task-5', 'task-6']);
        expect(taskById('task-1')).toEqual(makeTasks()[0]);
        expect(notifier.showError).toHaveBeenCalledWith(
          'snackbar.moveFailed',
          { title: 'Prepare Q4 budget report' },
          serverError,
        );
      });

      it('restores the order exactly, and records no event', async () => {
        await store.moveTo('task-2', 'done', 0);

        expect(storedOrder()).toEqual({ todo: [], in_progress: [], done: [] });
        expect(events.events()).toEqual([]);
      });
    });

    it('undoes only its own change when an earlier move fails after a later one succeeded', async () => {
      const succeed = gateway.handlers.patchStatus;
      const firstRequest = new Subject<Task>();
      gateway.handlers.patchStatus = () => firstRequest;
      const firstMove = store.moveTo('task-1', 'in_progress');
      gateway.handlers.patchStatus = succeed;
      await expect(store.moveTo('task-1', 'done', 0)).resolves.toBe(true);

      firstRequest.error(serverError);

      await expect(firstMove).resolves.toBe(false);
      // The server refused the first change but accepted the second, so the card stays done.
      expect(taskById('task-1')?.status).toBe('done');
      expect(ids(store.byStatus().done)).toEqual(['task-1', 'task-5', 'task-6']);
      expect(notifier.showError).toHaveBeenCalledTimes(1);
    });
  });

  describe('remove', () => {
    beforeEach(setup);

    it('removes the card at once, then tells the server', async () => {
      const pending = new Subject<void>();
      gateway.handlers.remove = () => pending;

      const result = store.remove('task-2');

      expect(ids(store.tasks())).not.toContain('task-2');
      expect(gateway.calls.remove).toEqual(['task-2']);
      pending.next();
      pending.complete();
      await expect(result).resolves.toBe(true);
    });

    it('records a deleted event with the title the task had', async () => {
      await store.remove('task-2');

      expect(events.events()).toMatchObject([
        { type: 'deleted', taskId: 'task-2', title: 'Update documentation' },
      ]);
    });

    it('forgets the task in the stored order', async () => {
      await store.moveTo('task-2', 'todo', 0);
      await store.remove('task-2');

      expect(storedOrder()).toMatchObject({ todo: ['task-1'] });
    });

    it('brings the card back at its old position when the server refuses', async () => {
      gateway.handlers.remove = () => throwError(() => serverError);

      const result = await store.remove('task-2');

      expect(result).toBe(false);
      expect(ids(store.tasks())).toEqual(ids(makeTasks()));
      expect(events.events()).toEqual([]);
      expect(notifier.showError).toHaveBeenCalledWith(
        'snackbar.deleteFailed',
        { title: 'Update documentation' },
        serverError,
      );
    });

    it('also restores the dragged position of a card whose deletion failed', async () => {
      await store.moveTo('task-2', 'todo', 0);
      gateway.handlers.remove = () => throwError(() => serverError);

      await store.remove('task-2');

      expect(ids(store.byStatus().todo)).toEqual(['task-2', 'task-1']);
    });

    it('does nothing for an unknown task', async () => {
      await expect(store.remove('nope')).resolves.toBe(false);

      expect(gateway.calls.remove).toEqual([]);
    });
  });

  describe('create', () => {
    beforeEach(setup);

    const draft: TaskDraft = {
      title: 'Write the README',
      description: '',
      status: 'todo',
      priority: 'medium',
      dueDate: '2026-12-20',
      assignee: JOHN,
      tags: ['Docs'],
    };

    it('adds the task the server returns and records an event', async () => {
      const created = await store.create(draft);

      expect(created).toMatchObject({ id: 'task-new', title: 'Write the README' });
      expect(ids(store.byStatus().todo)).toEqual(['task-1', 'task-2', 'task-new']);
      expect(events.events()).toMatchObject([
        { type: 'created', taskId: 'task-new', title: 'Write the README' },
      ]);
    });

    it('stamps completedAt on a task created as done', async () => {
      vi.useFakeTimers({ now: new Date('2026-12-04T08:00:00.000Z'), toFake: ['Date'] });
      try {
        await store.create({ ...draft, status: 'done' });

        expect(gateway.calls.create[0].completedAt).toBe('2026-12-04T08:00:00.000Z');
      } finally {
        vi.useRealTimers();
      }
    });

    it('leaves the list untouched and rejects when the server refuses', async () => {
      gateway.handlers.create = () => throwError(() => serverError);

      await expect(store.create(draft)).rejects.toBe(serverError);

      expect(ids(store.tasks())).toEqual(ids(makeTasks()));
      expect(events.events()).toEqual([]);
    });
  });

  describe('update', () => {
    beforeEach(setup);

    it('replaces the task with what the server returns', async () => {
      const saved = await store.update('task-1', draftOf(makeTasks()[0], { title: 'Renamed' }));

      expect(saved.title).toBe('Renamed');
      expect(taskById('task-1')?.title).toBe('Renamed');
      expect(gateway.calls.update[0].id).toBe('task-1');
    });

    it('records an updated event when a field changed', async () => {
      await store.update('task-1', draftOf(makeTasks()[0], { priority: 'low' }));

      expect(events.events()).toMatchObject([{ type: 'updated', taskId: 'task-1' }]);
    });

    it('records nothing when the save changed nothing', async () => {
      await store.update('task-1', draftOf(makeTasks()[0]));

      expect(events.events()).toEqual([]);
    });

    it('sends a card to the end of its new column when the status changed', async () => {
      await store.update('task-1', draftOf(makeTasks()[0], { status: 'in_progress' }));

      expect(ids(store.byStatus().in_progress)).toEqual(['task-3', 'task-4', 'task-1']);
      expect(events.events().map((event) => event.type)).toEqual(['moved']);
    });

    it('records both events when a field and the status changed', async () => {
      await store.update(
        'task-1',
        draftOf(makeTasks()[0], { title: 'Renamed', status: 'in_progress' }),
      );

      expect(events.events().map((event) => event.type)).toEqual(['moved', 'updated']);
    });

    it('keeps completedAt while a task stays done and drops it when it leaves done', async () => {
      const done = makeTasks()[4];

      await store.update('task-5', draftOf(done, { title: 'Still done' }));
      expect(gateway.calls.update[0].draft.completedAt).toBe(done.completedAt);

      await store.update('task-5', draftOf(done, { status: 'todo' }));
      expect(gateway.calls.update[1].draft).not.toHaveProperty('completedAt');
    });

    it('rejects and changes nothing when the server refuses', async () => {
      gateway.handlers.update = () => throwError(() => serverError);

      await expect(
        store.update('task-1', draftOf(makeTasks()[0], { title: 'Renamed' })),
      ).rejects.toBe(serverError);

      expect(taskById('task-1')?.title).toBe('Prepare Q4 budget report');
    });
  });

  describe('clearOrder', () => {
    beforeEach(setup);

    it('puts every column back in API order', async () => {
      await store.moveTo('task-2', 'todo', 0);
      expect(ids(store.byStatus().todo)).toEqual(['task-2', 'task-1']);

      store.clearOrder();

      expect(ids(store.byStatus().todo)).toEqual(['task-1', 'task-2']);
      expect(storedOrder()).toEqual({ todo: [], in_progress: [], done: [] });
    });
  });

  describe('on "Reset demo data"', () => {
    beforeEach(setup);

    it('forgets the dragged order and fetches the restored list', async () => {
      await store.moveTo('task-2', 'todo', 0);
      const reloads = gateway.tasks.reloads;

      TestBed.inject(DemoData).reset();

      expect(ids(store.byStatus().todo)).toEqual(['task-1', 'task-2']);
      expect(storedOrder()).toEqual({ todo: [], in_progress: [], done: [] });
      // The activity log asks for the restored list too: a refresh already under way ignores it.
      expect(gateway.tasks.reloads).toBeGreaterThan(reloads);
      expect(gateway.users.reloads).toBeGreaterThan(0);
    });
  });

  describe('the clock', () => {
    const FIXED = '2026-12-04T08:00:00.000Z';

    beforeEach(() => configure([{ provide: NOW, useValue: () => new Date(FIXED) }]));

    it('stamps completedAt on a task created as done from the NOW clock', async () => {
      await store.create(draftOf(makeTasks()[0], { status: 'done' }));

      expect(gateway.calls.create[0].completedAt).toBe(FIXED);
    });

    it('stamps completedAt on a task saved into done from the NOW clock', async () => {
      await store.update('task-1', draftOf(makeTasks()[0], { status: 'done' }));

      expect(gateway.calls.update[0].draft.completedAt).toBe(FIXED);
    });

    it('stamps completedAt on a card moved to done from the NOW clock', async () => {
      await store.moveTo('task-1', 'done');

      expect(taskById('task-1')?.completedAt).toBe(FIXED);
      expect(gateway.calls.patchStatus[0].patch.completedAt).toBe(FIXED);
    });
  });

  it('survives a localStorage that refuses writes', async () => {
    setup();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });

    await expect(store.moveTo('task-2', 'todo', 0)).resolves.toBe(true);

    expect(ids(store.byStatus().todo)).toEqual(['task-2', 'task-1']);
    expect(warn).toHaveBeenCalled();
  });
});
