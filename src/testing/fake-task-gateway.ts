import { Provider, signal, WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { defer, Observable, of } from 'rxjs';

import { ReadResource } from '@features/tasks/data/read-resource';
import { StatusPatch, TaskGateway } from '@features/tasks/data/task-gateway';
import { Assignee, Statistic, Task, TaskDraft } from '@features/tasks/domain/task';

/** A {@link ReadResource} whose state a test sets directly. It starts loaded and empty. */
export class FakeResource<T> implements ReadResource<T> {
  readonly value: WritableSignal<T>;
  readonly isLoading = signal(false);
  readonly loaded = signal(true);
  readonly error = signal<Error | undefined>(undefined);

  /** Number of `reload()` calls so far. */
  reloads = 0;

  constructor(initial: T) {
    this.value = signal(initial);
  }

  reload(): boolean {
    this.reloads += 1;
    return true;
  }

  /** The state after a successful response. */
  succeed(value: T): void {
    this.value.set(value);
    this.isLoading.set(false);
    this.loaded.set(true);
    this.error.set(undefined);
  }

  /** The state of a first load that is still waiting for the server. */
  startLoading(): void {
    this.isLoading.set(true);
    this.loaded.set(false);
    this.error.set(undefined);
  }

  /** The state after a failed request. */
  fail(error: Error): void {
    this.isLoading.set(false);
    this.loaded.set(false);
    this.error.set(error);
  }
}

/** What a test can swap in to decide how each mutation behaves. */
export interface FakeHandlers {
  create(draft: TaskDraft): Observable<Task>;
  update(id: string, draft: TaskDraft): Observable<Task>;
  patchStatus(id: string, patch: StatusPatch): Observable<Task>;
  remove(id: string): Observable<void>;
}

/**
 * An in-memory {@link TaskGateway} for tests: no HTTP, no timers.
 *
 * Reads are {@link FakeResource}s the test fills. Mutations succeed immediately by default,
 * answering what a server would; replace an entry of `handlers` to fail (`throwError`) or to
 * stay pending (return a `Subject`). `calls` records everything that was asked of it.
 */
export class FakeTaskGateway extends TaskGateway {
  readonly tasks = new FakeResource<readonly Task[]>([]);
  readonly users = new FakeResource<readonly Assignee[]>([]);
  readonly statistics = new FakeResource<readonly Statistic[]>([]);

  readonly calls = {
    create: [] as TaskDraft[],
    update: [] as { id: string; draft: TaskDraft }[],
    patchStatus: [] as { id: string; patch: StatusPatch }[],
    remove: [] as string[],
  };

  handlers: FakeHandlers = {
    create: (draft) =>
      of({
        ...draft,
        id: 'task-new',
        createdAt: '2026-12-04T12:00:00.000Z',
        updatedAt: '2026-12-04T12:00:00.000Z',
      }),
    update: (id, draft) =>
      of({
        ...this.existing(id),
        ...draft,
        id,
        updatedAt: '2026-12-04T12:00:00.000Z',
      }),
    patchStatus: (id, { status, completedAt }) => {
      const task: Task = { ...this.existing(id), status };
      if (completedAt === null) {
        delete task.completedAt;
      } else {
        task.completedAt = completedAt;
      }
      return of(task);
    },
    remove: () => of(undefined),
  };

  create(draft: TaskDraft): Observable<Task> {
    return defer(() => {
      this.calls.create.push(draft);
      return this.handlers.create(draft);
    });
  }

  update(id: string, draft: TaskDraft): Observable<Task> {
    return defer(() => {
      this.calls.update.push({ id, draft });
      return this.handlers.update(id, draft);
    });
  }

  patchStatus(id: string, patch: StatusPatch): Observable<Task> {
    return defer(() => {
      this.calls.patchStatus.push({ id, patch });
      return this.handlers.patchStatus(id, patch);
    });
  }

  remove(id: string): Observable<void> {
    return defer(() => {
      this.calls.remove.push(id);
      return this.handlers.remove(id);
    });
  }

  private existing(id: string): Task {
    const task = this.tasks.value().find((candidate) => candidate.id === id);
    if (!task) {
      throw new Error(`FakeTaskGateway: no task ${id} to answer with`);
    }
    return task;
  }
}

/** Binds the gateway port to {@link FakeTaskGateway}; read it back with `injectFakeTaskGateway()`. */
export function provideFakeTaskGateway(): Provider {
  return { provide: TaskGateway, useClass: FakeTaskGateway };
}

/**
 * The fake that {@link provideFakeTaskGateway} bound, for a test that fills its reads or makes
 * them load or fail. It lets a spec outside the tasks feature reach the fake without importing the
 * port, which only `@features/tasks` is allowed to expose.
 */
export function injectFakeTaskGateway(): FakeTaskGateway {
  return TestBed.inject(TaskGateway) as FakeTaskGateway;
}
