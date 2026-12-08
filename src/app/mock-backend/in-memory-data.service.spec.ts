import { HttpClient, provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { InMemoryDbService } from 'angular-in-memory-web-api';
import { firstValueFrom } from 'rxjs';

import type { Assignee, Statistic, Task, TaskDraft } from '@features/tasks';
import { InMemoryDataService, MOCK_DB_STORAGE_KEY } from './in-memory-data.service';
import { provideMockApi } from './provide-mock-api';
import { STATISTICS_SEED, TASKS_SEED } from './seed-data';

const SEEDED_TASK_COUNT = TASKS_SEED.tasks.length;

function storedTasks(): Task[] {
  const raw = localStorage.getItem(MOCK_DB_STORAGE_KEY);
  return raw === null ? [] : (JSON.parse(raw) as { tasks: Task[] }).tasks;
}

/**
 * Noon, `days` calendar days after the day the seed was generated. Built from local-time parts so
 * the shift is exactly `days` in any time zone the tests run in.
 */
function daysAfterSeedDay(days: number): Date {
  const seededOn = new Date(TASKS_SEED.meta.lastUpdated);
  return new Date(seededOn.getFullYear(), seededOn.getMonth(), seededOn.getDate() + days, 12);
}

/**
 * A seeded `YYYY-MM-DD` date moved by `days` calendar days. Computed in UTC from the string's parts,
 * so the expectation follows whatever `generate-data.js` last wrote and never depends on time zone.
 */
function shiftedSeedDate(isoDate: string, days: number): string {
  const [year, month, day] = isoDate.slice(0, 10).split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

function seededTask(id: string): Task {
  const task = TASKS_SEED.tasks.find((candidate) => candidate.id === id);
  if (!task) {
    throw new Error(`No seeded task ${id}`);
  }
  return task;
}

describe('InMemoryDataService', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  describe('createDb', () => {
    it('seeds tasks from tasks.json', () => {
      const { tasks } = new InMemoryDataService().createDb();

      expect(tasks).toHaveLength(SEEDED_TASK_COUNT);
      expect(tasks.map((task) => task.id)).toEqual(TASKS_SEED.tasks.map((task) => task.id));
    });

    it('derives users as the distinct assignees of the seeded tasks, in first-seen order', () => {
      const { users } = new InMemoryDataService().createDb();

      expect(users.map((user) => user.id)).toEqual([
        'user-001',
        'user-002',
        'user-003',
        'user-004',
      ]);
      expect(users[0]).toMatchObject({ name: 'John Doe', email: 'john.doe@company.com' });
    });

    it('seeds statistics from statistics.json', () => {
      const { statistics } = new InMemoryDataService().createDb();

      expect(statistics).toEqual(STATISTICS_SEED.statistics);
    });

    it('returns independent copies, so mutating one db never leaks into the seed or the next db', () => {
      const service = new InMemoryDataService();
      const first = service.createDb();
      first.tasks.pop();
      first.tasks[0].title = 'changed';

      const second = service.createDb();

      expect(second.tasks).toHaveLength(SEEDED_TASK_COUNT);
      expect(second.tasks[0].title).toBe(TASKS_SEED.tasks[0].title);
      expect(TASKS_SEED.tasks[0].title).not.toBe('changed');
    });
  });

  describe('seed dates', () => {
    afterEach(() => vi.useRealTimers());

    it('moves the seeded dates onto today when the database is first seeded', () => {
      vi.useFakeTimers({ now: daysAfterSeedDay(6), toFake: ['Date'] });

      const { tasks } = new InMemoryDataService().createDb();

      // Six days after the seeding day, every seeded date has moved six days forward.
      expect(tasks.find((task) => task.id === 'task-001')?.dueDate).toBe(
        shiftedSeedDate(seededTask('task-001').dueDate, 6),
      );
    });

    it('keeps the seeded distances: overdue tasks stay overdue and done tasks stay completed', () => {
      vi.useFakeTimers({ now: daysAfterSeedDay(30), toFake: ['Date'] });

      const { tasks } = new InMemoryDataService().createDb();

      const overdue = tasks.find((task) => task.id === 'task-015');
      const completed = tasks.find((task) => task.id === 'task-009');
      expect(overdue?.dueDate).toBe(shiftedSeedDate(seededTask('task-015').dueDate, 30));
      expect(new Date(completed?.completedAt as string).getTime()).toBeGreaterThan(
        new Date(seededTask('task-009').completedAt as string).getTime(),
      );
    });

    it('leaves the seed dates as generated when the app runs on the seeding day', () => {
      vi.useFakeTimers({ now: daysAfterSeedDay(0), toFake: ['Date'] });

      const { tasks } = new InMemoryDataService().createDb();

      expect(tasks).toEqual(TASKS_SEED.tasks);
    });

    it('never touches the seed object itself', () => {
      vi.useFakeTimers({ now: daysAfterSeedDay(10), toFake: ['Date'] });
      const before = structuredClone(TASKS_SEED.tasks);

      new InMemoryDataService().createDb();

      expect(TASKS_SEED.tasks).toEqual(before);
    });

    it('does not rebase persisted tasks, because they are user data', () => {
      const persisted = { ...seededTask('task-001'), title: 'Persisted', dueDate: '2026-12-06' };
      localStorage.setItem(MOCK_DB_STORAGE_KEY, JSON.stringify({ tasks: [persisted] }));
      vi.useFakeTimers({ now: daysAfterSeedDay(20), toFake: ['Date'] });

      const { tasks } = new InMemoryDataService().createDb();

      expect(tasks).toEqual([persisted]);
    });

    it('rebases again when the demo data is reset, so "today" is the day of the reset', () => {
      vi.useFakeTimers({ now: daysAfterSeedDay(0), toFake: ['Date'] });
      const service = new InMemoryDataService();
      const { tasks } = service.createDb();

      vi.setSystemTime(daysAfterSeedDay(6));
      service.resetDb();

      expect(tasks.find((task) => task.id === 'task-001')?.dueDate).toBe(
        shiftedSeedDate(seededTask('task-001').dueDate, 6),
      );
    });
  });

  describe('persistence', () => {
    const persistedTask = { ...TASKS_SEED.tasks[0], id: 'task-099', title: 'Persisted' };

    it('loads tasks from localStorage when present', () => {
      localStorage.setItem(MOCK_DB_STORAGE_KEY, JSON.stringify({ tasks: [persistedTask] }));

      const { tasks } = new InMemoryDataService().createDb();

      expect(tasks).toEqual([persistedTask]);
    });

    it('keeps users and statistics from the seed when tasks are persisted', () => {
      localStorage.setItem(MOCK_DB_STORAGE_KEY, JSON.stringify({ tasks: [persistedTask] }));

      const { users, statistics } = new InMemoryDataService().createDb();

      expect(users).toHaveLength(4);
      expect(statistics).toHaveLength(STATISTICS_SEED.statistics.length);
    });

    it('treats an empty persisted list as valid, because deleting every task is a real state', () => {
      localStorage.setItem(MOCK_DB_STORAGE_KEY, JSON.stringify({ tasks: [] }));

      expect(new InMemoryDataService().createDb().tasks).toEqual([]);
    });

    it('falls back to the seed and warns when the stored JSON is corrupt', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      localStorage.setItem(MOCK_DB_STORAGE_KEY, '{not json');

      expect(new InMemoryDataService().createDb().tasks).toHaveLength(SEEDED_TASK_COUNT);
      expect(warn).toHaveBeenCalledOnce();
    });

    it.each([
      ['an array instead of an object', '[]'],
      ['a missing tasks key', '{}'],
      ['tasks that are not an array', '{"tasks":"nope"}'],
      ['tasks without string ids', '{"tasks":[{"id":1}]}'],
    ])('falls back to the seed for %s', (_label, stored) => {
      vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      localStorage.setItem(MOCK_DB_STORAGE_KEY, stored);

      expect(new InMemoryDataService().createDb().tasks).toHaveLength(SEEDED_TASK_COUNT);
    });

    it('falls back to the seed when localStorage is not readable', () => {
      vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
        throw new DOMException('denied', 'SecurityError');
      });

      expect(new InMemoryDataService().createDb().tasks).toHaveLength(SEEDED_TASK_COUNT);
    });
  });

  describe('resetDb', () => {
    it('clears the persisted database', () => {
      localStorage.setItem(MOCK_DB_STORAGE_KEY, JSON.stringify({ tasks: [] }));

      new InMemoryDataService().resetDb();

      expect(localStorage.getItem(MOCK_DB_STORAGE_KEY)).toBeNull();
    });

    it('restores the seed in the live database in place', () => {
      const service = new InMemoryDataService();
      const { tasks } = service.createDb();
      tasks.length = 0;

      service.resetDb();

      expect(tasks).toHaveLength(SEEDED_TASK_COUNT);
    });

    it('does not throw when localStorage is unavailable', () => {
      vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
        throw new DOMException('denied', 'SecurityError');
      });

      expect(() => new InMemoryDataService().resetDb()).not.toThrow();
    });
  });

  describe('genId', () => {
    const service = new InMemoryDataService();

    it('continues after the highest existing number, zero padded', () => {
      expect(service.genId(TASKS_SEED.tasks, 'tasks')).toBe('task-018');
    });

    it('never fills gaps', () => {
      expect(service.genId([{ id: 'task-001' }, { id: 'task-009' }], 'tasks')).toBe('task-010');
    });

    it('starts at 001 for an empty collection', () => {
      expect(service.genId([], 'tasks')).toBe('task-001');
    });

    it('ignores ids that do not follow the prefix-number pattern', () => {
      expect(
        service.genId([{ id: 'legacy' }, { id: 'task-004' }, { id: 'user-050' }], 'tasks'),
      ).toBe('task-005');
    });

    it('uses a prefix per collection', () => {
      expect(service.genId([{ id: 'user-004' }], 'users')).toBe('user-005');
    });
  });
});

describe('InMemoryDataService over HttpClient', () => {
  const draft: TaskDraft = {
    title: 'Write the README',
    description: 'Document the architecture decisions',
    status: 'todo',
    priority: 'medium',
    dueDate: '2026-12-31',
    assignee: TASKS_SEED.tasks[0].assignee,
    tags: ['Docs'],
  };

  let http: HttpClient;

  function configure(): void {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideMockApi({ delay: 0 })],
    });
    http = TestBed.inject(HttpClient);
  }

  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ now: new Date('2026-12-04T10:00:00.000Z'), toFake: ['Date'] });
    configure();
  });

  afterEach(() => vi.useRealTimers());

  it('serves the three collections', async () => {
    const tasks = await firstValueFrom(http.get<Task[]>('api/tasks'));
    const users = await firstValueFrom(http.get<Assignee[]>('api/users'));
    const statistics = await firstValueFrom(http.get<Statistic[]>('api/statistics'));

    expect(tasks).toHaveLength(SEEDED_TASK_COUNT);
    expect(users).toHaveLength(4);
    expect(statistics).toHaveLength(4);
  });

  it('serves one task by id', async () => {
    const task = await firstValueFrom(http.get<Task>('api/tasks/task-005'));

    expect(task.title).toBe('Implement user authentication');
  });

  it('answers 404 for an unknown task', async () => {
    await expect(firstValueFrom(http.get('api/tasks/task-999'))).rejects.toMatchObject({
      status: 404,
    });
  });

  describe('POST', () => {
    it('creates a task with a server-assigned id and timestamps', async () => {
      const created = await firstValueFrom(http.post<Task>('api/tasks', draft));

      expect(created).toMatchObject({
        ...draft,
        id: 'task-018',
        createdAt: '2026-12-04T10:00:00.000Z',
        updatedAt: '2026-12-04T10:00:00.000Z',
      });
      const all = await firstValueFrom(http.get<Task[]>('api/tasks'));
      expect(all).toHaveLength(SEEDED_TASK_COUNT + 1);
    });

    it('ignores client-supplied server fields', async () => {
      const created = await firstValueFrom(
        http.post<Task>('api/tasks', { ...draft, createdAt: '1999-01-01T00:00:00.000Z' }),
      );

      expect(created.createdAt).toBe('2026-12-04T10:00:00.000Z');
    });

    it('persists the new task to localStorage', async () => {
      await firstValueFrom(http.post<Task>('api/tasks', draft));

      expect(storedTasks()).toHaveLength(SEEDED_TASK_COUNT + 1);
      expect(storedTasks().at(-1)?.id).toBe('task-018');
    });

    it('rejects a body that is not a JSON object', async () => {
      await expect(firstValueFrom(http.post('api/tasks', 'oops'))).rejects.toMatchObject({
        status: 400,
      });
      expect(localStorage.getItem(MOCK_DB_STORAGE_KEY)).toBeNull();
    });
  });

  describe('PUT', () => {
    it('replaces the task but keeps id and createdAt, and refreshes updatedAt', async () => {
      const original = await firstValueFrom(http.get<Task>('api/tasks/task-001'));
      vi.setSystemTime(new Date('2026-12-05T08:30:00.000Z'));

      const replaced = await firstValueFrom(
        http.put<Task>('api/tasks/task-001', {
          ...draft,
          id: 'task-001',
          createdAt: '1999-01-01T00:00:00.000Z',
        }),
      );

      expect(replaced).toMatchObject({
        ...draft,
        id: 'task-001',
        createdAt: original.createdAt,
        updatedAt: '2026-12-05T08:30:00.000Z',
      });
      expect(storedTasks().find((task) => task.id === 'task-001')?.title).toBe(draft.title);
    });

    it('drops fields that are missing from the replacement', async () => {
      const done = {
        ...draft,
        id: 'task-009',
        status: 'done',
        completedAt: '2026-12-01T00:00:00Z',
      };
      await firstValueFrom(http.put<Task>('api/tasks/task-009', done));

      const reopened = await firstValueFrom(
        http.put<Task>('api/tasks/task-009', { ...draft, id: 'task-009' }),
      );

      expect(reopened.completedAt).toBeUndefined();
    });

    it('answers 404 for an unknown task instead of creating it', async () => {
      await expect(
        firstValueFrom(http.put('api/tasks/task-999', { ...draft, id: 'task-999' })),
      ).rejects.toMatchObject({ status: 404 });
    });

    it('answers 400 when the body id contradicts the URL', async () => {
      await expect(
        firstValueFrom(http.put('api/tasks/task-001', { ...draft, id: 'task-002' })),
      ).rejects.toMatchObject({ status: 400 });
    });
  });

  describe('PATCH', () => {
    it('merges the changes, keeps everything else, and refreshes updatedAt', async () => {
      const original = await firstValueFrom(http.get<Task>('api/tasks/task-001'));
      vi.setSystemTime(new Date('2026-12-05T08:30:00.000Z'));

      const patched = await firstValueFrom(
        http.patch<Task>('api/tasks/task-001', { status: 'in_progress', id: 'task-001' }),
      );

      expect(patched).toEqual({
        ...original,
        status: 'in_progress',
        updatedAt: '2026-12-05T08:30:00.000Z',
      });
    });

    it('cannot change createdAt', async () => {
      const original = await firstValueFrom(http.get<Task>('api/tasks/task-001'));

      const patched = await firstValueFrom(
        http.patch<Task>('api/tasks/task-001', { createdAt: '1999-01-01T00:00:00.000Z' }),
      );

      expect(patched.createdAt).toBe(original.createdAt);
    });

    it('persists the change to localStorage', async () => {
      await firstValueFrom(http.patch<Task>('api/tasks/task-001', { title: 'Renamed' }));

      expect(storedTasks().find((task) => task.id === 'task-001')?.title).toBe('Renamed');
    });

    it('answers 404 for an unknown task', async () => {
      await expect(
        firstValueFrom(http.patch('api/tasks/task-999', { title: 'x' })),
      ).rejects.toMatchObject({ status: 404 });
    });

    it('answers 405 for collections that are read-only (library default)', async () => {
      await expect(
        firstValueFrom(http.patch('api/users/user-001', { name: 'x' })),
      ).rejects.toMatchObject({ status: 405 });
    });
  });

  describe('DELETE', () => {
    it('removes the task and persists the removal', async () => {
      await firstValueFrom(http.delete('api/tasks/task-001'));

      const all = await firstValueFrom(http.get<Task[]>('api/tasks'));
      expect(all.map((task) => task.id)).not.toContain('task-001');
      expect(storedTasks()).toHaveLength(SEEDED_TASK_COUNT - 1);
    });

    it('answers 404 for an unknown task', async () => {
      await expect(firstValueFrom(http.delete('api/tasks/task-999'))).rejects.toMatchObject({
        status: 404,
      });
    });

    it('does not reuse the id of a deleted task that is not the newest', async () => {
      await firstValueFrom(http.delete('api/tasks/task-003'));

      const created = await firstValueFrom(http.post<Task>('api/tasks', draft));

      expect(created.id).toBe('task-018');
    });
  });

  describe('completedAt', () => {
    const CREATED_AT = '2026-12-04T10:00:00.000Z';
    const LATER = '2026-12-05T08:30:00.000Z';

    /** Seeded: `task-001` is to do, `task-009` is done and has a completedAt. */
    const get = (id: string) => firstValueFrom(http.get<Task>(`api/tasks/${id}`));

    describe('on create', () => {
      it('is absent for a task that is not done', async () => {
        const created = await firstValueFrom(http.post<Task>('api/tasks', draft));

        expect(created.completedAt).toBeUndefined();
        expect('completedAt' in created).toBe(false);
      });

      it('is now for a task created as done', async () => {
        const created = await firstValueFrom(
          http.post<Task>('api/tasks', { ...draft, status: 'done' }),
        );

        expect(created.completedAt).toBe(CREATED_AT);
      });

      it('is owned by the server: a client-supplied value is ignored, done or not', async () => {
        const stale = '1999-01-01T00:00:00.000Z';

        const open = await firstValueFrom(
          http.post<Task>('api/tasks', { ...draft, completedAt: stale }),
        );
        const done = await firstValueFrom(
          http.post<Task>('api/tasks', { ...draft, status: 'done', completedAt: stale }),
        );

        expect(open.completedAt).toBeUndefined();
        expect(done.completedAt).toBe(CREATED_AT);
      });
    });

    describe('when the status changes', () => {
      it('is stamped with now when a task becomes done (PATCH)', async () => {
        vi.setSystemTime(new Date(LATER));

        const patched = await firstValueFrom(
          http.patch<Task>('api/tasks/task-001', { status: 'done' }),
        );

        expect(patched.completedAt).toBe(LATER);
        expect(patched.updatedAt).toBe(LATER);
        expect((await get('task-001')).completedAt).toBe(LATER);
        expect(storedTasks().find((task) => task.id === 'task-001')?.completedAt).toBe(LATER);
      });

      it('is stamped with now when a task becomes done (PUT)', async () => {
        vi.setSystemTime(new Date(LATER));

        const replaced = await firstValueFrom(
          http.put<Task>('api/tasks/task-001', { ...draft, id: 'task-001', status: 'done' }),
        );

        expect(replaced.completedAt).toBe(LATER);
      });

      it('is removed when a done task is reopened (PATCH)', async () => {
        expect((await get('task-009')).completedAt).toBeDefined();

        const patched = await firstValueFrom(
          http.patch<Task>('api/tasks/task-009', { status: 'in_progress' }),
        );

        expect('completedAt' in patched).toBe(false);
        expect('completedAt' in (await get('task-009'))).toBe(false);
        expect(storedTasks().find((task) => task.id === 'task-009')).not.toHaveProperty(
          'completedAt',
        );
      });

      it('is removed when a done task is reopened (PUT)', async () => {
        const reopened = await firstValueFrom(
          http.put<Task>('api/tasks/task-009', { ...draft, id: 'task-009', status: 'todo' }),
        );

        expect('completedAt' in reopened).toBe(false);
      });

      it('is stamped again, with the new time, when a reopened task is completed once more', async () => {
        await firstValueFrom(http.patch('api/tasks/task-009', { status: 'todo' }));
        vi.setSystemTime(new Date(LATER));

        const completedAgain = await firstValueFrom(
          http.patch<Task>('api/tasks/task-009', { status: 'done' }),
        );

        expect(completedAgain.completedAt).toBe(LATER);
      });
    });

    describe('while a task stays done', () => {
      it('is kept when an unrelated field changes, while updatedAt moves on', async () => {
        const before = await get('task-009');
        vi.setSystemTime(new Date(LATER));

        const patched = await firstValueFrom(
          http.patch<Task>('api/tasks/task-009', { title: 'Renamed' }),
        );

        expect(patched.completedAt).toBe(before.completedAt);
        expect(patched.updatedAt).toBe(LATER);
      });

      it('is kept when "done" is sent again', async () => {
        const before = await get('task-009');
        vi.setSystemTime(new Date(LATER));

        const patched = await firstValueFrom(
          http.patch<Task>('api/tasks/task-009', { status: 'done' }),
        );

        expect(patched.completedAt).toBe(before.completedAt);
      });

      it('is kept by a PUT that leaves it out, although PUT replaces everything else', async () => {
        const before = await get('task-009');

        const replaced = await firstValueFrom(
          http.put<Task>('api/tasks/task-009', { ...draft, id: 'task-009', status: 'done' }),
        );

        expect(replaced.completedAt).toBe(before.completedAt);
      });

      it('cannot be rewritten by the client', async () => {
        const before = await get('task-009');

        const patched = await firstValueFrom(
          http.patch<Task>('api/tasks/task-009', { completedAt: '1999-01-01T00:00:00.000Z' }),
        );

        expect(patched.completedAt).toBe(before.completedAt);
      });

      it('is stamped on a done task that has none, so that "done implies completedAt" holds', async () => {
        const withoutTimestamp: Partial<Task> = await get('task-009');
        delete withoutTimestamp.completedAt;
        localStorage.setItem(MOCK_DB_STORAGE_KEY, JSON.stringify({ tasks: [withoutTimestamp] }));
        TestBed.resetTestingModule();
        configure();
        vi.setSystemTime(new Date(LATER));

        const patched = await firstValueFrom(
          http.patch<Task>('api/tasks/task-009', { title: 'Renamed' }),
        );

        expect(patched.completedAt).toBe(LATER);
      });
    });

    describe('on a task that is not done', () => {
      it('stays absent, and a client-supplied value is ignored', async () => {
        const patched = await firstValueFrom(
          http.patch<Task>('api/tasks/task-001', { completedAt: '1999-01-01T00:00:00.000Z' }),
        );

        expect('completedAt' in patched).toBe(false);
      });
    });
  });

  describe('across a page refresh', () => {
    it('serves the persisted changes from a freshly created backend', async () => {
      await firstValueFrom(http.post<Task>('api/tasks', draft));
      await firstValueFrom(http.delete('api/tasks/task-002'));

      TestBed.resetTestingModule();
      configure();

      const all = await firstValueFrom(http.get<Task[]>('api/tasks'));
      expect(all).toHaveLength(SEEDED_TASK_COUNT);
      expect(all.map((task) => task.id)).toContain('task-018');
      expect(all.map((task) => task.id)).not.toContain('task-002');
    });

    it('goes back to the seed after resetDb', async () => {
      await firstValueFrom(http.post<Task>('api/tasks', draft));

      (TestBed.inject(InMemoryDbService) as InMemoryDataService).resetDb();

      const all = await firstValueFrom(http.get<Task[]>('api/tasks'));
      expect(all).toHaveLength(SEEDED_TASK_COUNT);
      expect(localStorage.getItem(MOCK_DB_STORAGE_KEY)).toBeNull();
    });
  });
});
