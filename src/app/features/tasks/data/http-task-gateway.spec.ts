import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { draftOf, makeTask, makeTasks, USERS } from '../../../../testing/task-fixtures';
import { Task } from '../domain/task';
import { HttpTaskGateway } from './http-task-gateway';
import { provideTasksData } from './provide-tasks-data';
import { TaskGateway } from './task-gateway';

describe('HttpTaskGateway', () => {
  let gateway: HttpTaskGateway;
  let http: HttpTestingController;

  /**
   * Lets effects run and promises settle, so a flushed response reaches the signals. It waits for
   * the app to be stable, which an unanswered request prevents: with one outstanding, only
   * `TestBed.tick()` (to issue it) is safe.
   */
  async function settle(): Promise<void> {
    TestBed.tick();
    await TestBed.inject(ApplicationRef).whenStable();
  }

  /** Answers the three initial reads; `tasks` is whatever body the tasks endpoint returns. */
  async function load(tasks: object = makeTasks()): Promise<void> {
    http.expectOne('api/users').flush(USERS);
    http.expectOne('api/statistics').flush([]);
    http.expectOne('api/tasks').flush(tasks);
    await settle();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideTasksData()],
    });
    gateway = TestBed.inject(TaskGateway) as HttpTaskGateway;
    http = TestBed.inject(HttpTestingController);
    TestBed.tick();
  });

  afterEach(() => http.verify());

  describe('provideTasksData', () => {
    it('binds the port to the HTTP adapter', async () => {
      expect(gateway).toBeInstanceOf(HttpTaskGateway);

      await load();
    });
  });

  describe('reads', () => {
    it('start empty and loading, and ask for the three endpoints', async () => {
      expect(gateway.tasks.value()).toEqual([]);
      expect(gateway.tasks.isLoading()).toBe(true);
      expect(gateway.tasks.loaded()).toBe(false);
      expect(gateway.tasks.error()).toBeUndefined();

      await load();
    });

    it('expose the responses', async () => {
      await load();

      expect(gateway.tasks.value()).toEqual(makeTasks());
      expect(gateway.users.value()).toEqual(USERS);
      expect(gateway.statistics.value()).toEqual([]);
      expect(gateway.tasks.isLoading()).toBe(false);
      expect(gateway.tasks.loaded()).toBe(true);
      expect(gateway.tasks.error()).toBeUndefined();
    });

    it('drop the null completedAt a merging server leaves on a reopened task', async () => {
      const reopened = { ...makeTask({ id: 'task-9' }), completedAt: null };

      await load([reopened]);

      expect(gateway.tasks.value()).toHaveLength(1);
      expect('completedAt' in gateway.tasks.value()[0]).toBe(false);
    });

    it('report a failure without throwing, and keep the empty default', async () => {
      http.expectOne('api/users').flush(USERS);
      http.expectOne('api/statistics').flush([]);
      http.expectOne('api/tasks').flush('boom', { status: 500, statusText: 'Server Error' });
      await settle();

      expect(gateway.tasks.error()).toBeInstanceOf(HttpErrorResponse);
      expect(gateway.tasks.value()).toEqual([]);
      expect(gateway.tasks.loaded()).toBe(false);
      expect(gateway.tasks.isLoading()).toBe(false);
    });

    it('reject a tasks body that is not a list', async () => {
      await load({ tasks: [] });

      expect(gateway.tasks.error()).toBeInstanceOf(TypeError);
      expect(gateway.tasks.value()).toEqual([]);
    });

    it('refresh in the background without losing what is on screen', async () => {
      await load();

      expect(gateway.tasks.reload()).toBe(true);
      TestBed.tick();

      expect(gateway.tasks.isLoading()).toBe(true);
      expect(gateway.tasks.loaded()).toBe(true);
      expect(gateway.tasks.value()).toEqual(makeTasks());

      http.expectOne('api/tasks').flush([makeTask({ id: 'task-9' })]);
      await settle();

      expect(gateway.tasks.value().map((task) => task.id)).toEqual(['task-9']);
      expect(gateway.tasks.isLoading()).toBe(false);
    });

    it('refuse to reload while a request is already running', async () => {
      expect(gateway.tasks.reload()).toBe(false);

      await load();
    });

    it('count a retry after a failure as a first load, not as a refresh', async () => {
      http.expectOne('api/users').flush(USERS);
      http.expectOne('api/statistics').flush([]);
      http.expectOne('api/tasks').flush('boom', { status: 500, statusText: 'Server Error' });
      await settle();

      expect(gateway.tasks.reload()).toBe(true);
      TestBed.tick();

      expect(gateway.tasks.isLoading()).toBe(true);
      expect(gateway.tasks.loaded()).toBe(false);

      http.expectOne('api/tasks').flush(makeTasks());
      await settle();

      expect(gateway.tasks.loaded()).toBe(true);
      expect(gateway.tasks.error()).toBeUndefined();
      expect(gateway.tasks.value()).toHaveLength(6);
    });
  });

  describe('mutations', () => {
    beforeEach(() => load());

    /** Answers the reload that follows a successful mutation. */
    async function answerReload(body: Task[] = makeTasks()): Promise<void> {
      TestBed.tick();
      http.expectOne({ method: 'GET', url: 'api/tasks' }).flush(body);
      await settle();
    }

    it('send nothing until they are subscribed to', () => {
      gateway.create(draftOf(makeTask()));
      gateway.update('task-1', draftOf(makeTask()));
      gateway.patchStatus('task-1', { status: 'done', completedAt: null });
      gateway.remove('task-1');

      http.expectNone((request) => request.method !== 'GET');
    });

    it('create posts the draft and emits the saved task', async () => {
      const draft = draftOf(makeTask({ title: 'Brand new' }));
      const saved = makeTask({ id: 'task-77', title: 'Brand new' });
      let received: Task | undefined;

      gateway.create(draft).subscribe((task) => (received = task));
      const request = http.expectOne({ method: 'POST', url: 'api/tasks' });
      expect(request.request.body).toEqual(draft);
      request.flush(saved);

      expect(received).toEqual(saved);
      await answerReload([...makeTasks(), saved]);
      expect(gateway.tasks.value()).toHaveLength(7);
    });

    it('update puts the draft at the task url', async () => {
      const draft = draftOf(makeTask({ id: 'task-1' }), { title: 'Renamed' });
      let received: Task | undefined;

      gateway.update('task-1', draft).subscribe((task) => (received = task));
      const request = http.expectOne({ method: 'PUT', url: 'api/tasks/task-1' });
      expect(request.request.body).toEqual(draft);
      request.flush(makeTask({ id: 'task-1', title: 'Renamed' }));

      expect(received?.title).toBe('Renamed');
      await answerReload();
    });

    it('patchStatus patches only the status and completedAt', async () => {
      const patch = { status: 'done', completedAt: '2026-12-04T10:00:00.000Z' } as const;

      gateway.patchStatus('task-1', patch).subscribe();
      const request = http.expectOne({ method: 'PATCH', url: 'api/tasks/task-1' });
      expect(request.request.body).toEqual(patch);
      request.flush(makeTask({ id: 'task-1', status: 'done', completedAt: patch.completedAt }));

      await answerReload();
    });

    it('patchStatus drops the null completedAt from the response', async () => {
      let received: Task | undefined;

      gateway.patchStatus('task-5', { status: 'todo', completedAt: null }).subscribe((task) => {
        received = task;
      });
      const request = http.expectOne({ method: 'PATCH', url: 'api/tasks/task-5' });
      expect(request.request.body).toEqual({ status: 'todo', completedAt: null });
      request.flush({ ...makeTask({ id: 'task-5' }), completedAt: null });

      expect(received && 'completedAt' in received).toBe(false);
      await answerReload();
    });

    it('remove deletes the task url and completes', async () => {
      let completed = false;

      gateway.remove('task-1').subscribe({ complete: () => (completed = true) });
      http.expectOne({ method: 'DELETE', url: 'api/tasks/task-1' }).flush(null);

      expect(completed).toBe(true);
      await answerReload();
    });

    it('encode the id in the url', async () => {
      gateway.remove('a/b c?d').subscribe();

      http.expectOne({ method: 'DELETE', url: 'api/tasks/a%2Fb%20c%3Fd' }).flush(null);
      await answerReload();
    });

    it('surface a failure to the subscriber and do not reload', async () => {
      let failure: unknown;

      gateway
        .update('task-1', draftOf(makeTask()))
        .subscribe({ error: (error) => (failure = error) });
      http
        .expectOne({ method: 'PUT', url: 'api/tasks/task-1' })
        .flush({ message: 'nope' }, { status: 422, statusText: 'Unprocessable' });
      TestBed.tick();

      expect(failure).toBeInstanceOf(HttpErrorResponse);
      expect((failure as HttpErrorResponse).status).toBe(422);
      http.expectNone({ method: 'GET', url: 'api/tasks' });
    });

    it('reload once, after the last of several overlapping mutations', async () => {
      gateway.remove('task-1').subscribe();
      gateway.remove('task-2').subscribe();
      const first = http.expectOne({ method: 'DELETE', url: 'api/tasks/task-1' });
      const second = http.expectOne({ method: 'DELETE', url: 'api/tasks/task-2' });

      first.flush(null);
      TestBed.tick();
      http.expectNone({ method: 'GET', url: 'api/tasks' });

      second.flush(null);
      await answerReload();
    });

    it('still reload when the last of the overlapping mutations is the one that failed', async () => {
      gateway.remove('task-1').subscribe();
      gateway.remove('task-2').subscribe({ error: () => undefined });
      const first = http.expectOne({ method: 'DELETE', url: 'api/tasks/task-1' });
      const second = http.expectOne({ method: 'DELETE', url: 'api/tasks/task-2' });

      first.flush(null);
      second.flush(null, { status: 500, statusText: 'Server Error' });

      await answerReload();
    });

    it('reload for a later mutation once an earlier batch has been refreshed', async () => {
      gateway.remove('task-1').subscribe();
      http.expectOne({ method: 'DELETE', url: 'api/tasks/task-1' }).flush(null);
      await answerReload();

      gateway.remove('task-2').subscribe();
      http.expectOne({ method: 'DELETE', url: 'api/tasks/task-2' }).flush(null);
      await answerReload();
    });
  });
});
