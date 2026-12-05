import { HttpClient, httpResource, HttpResourceRef } from '@angular/common/http';
import { computed, inject, Injectable } from '@angular/core';
import { defer, finalize, map, Observable, tap } from 'rxjs';

import { Assignee, Statistic, Task, TaskDraft } from '../domain/task';
import { ReadResource } from './read-resource';
import { StatusPatch, TaskGateway } from './task-gateway';

/** Base path of the REST API. Relative on purpose, so it resolves against `<base href>`. */
const API = 'api';

/**
 * The production {@link TaskGateway}: reads through `httpResource`, writes through `HttpClient`.
 *
 * Both go through the app's interceptors (cache, retry, error mapping), so failures arrive as
 * `AppError`s and a read can be answered from the GET cache.
 *
 * After a mutation succeeds, the task list is reloaded so it reflects the server. When several
 * mutations overlap, the reload waits for the last one: refetching in the middle would overwrite
 * the screen with a list that does not contain the changes still on their way.
 */
@Injectable()
export class HttpTaskGateway extends TaskGateway {
  private readonly http = inject(HttpClient);

  readonly tasks = toReadResource(
    httpResource<Task[]>(() => `${API}/tasks`, { defaultValue: [], parse: parseTasks }),
  );
  readonly users = toReadResource(
    httpResource<Assignee[]>(() => `${API}/users`, { defaultValue: [] }),
  );
  readonly statistics = toReadResource(
    httpResource<Statistic[]>(() => `${API}/statistics`, { defaultValue: [] }),
  );

  /** Mutations that have been subscribed to and not yet settled. */
  private inFlight = 0;

  /** A mutation succeeded since the list was last reloaded. */
  private stale = false;

  create(draft: TaskDraft): Observable<Task> {
    return this.mutate(this.http.post<Task>(`${API}/tasks`, draft)).pipe(map(normalizeTask));
  }

  update(id: string, draft: TaskDraft): Observable<Task> {
    return this.mutate(this.http.put<Task>(taskUrl(id), draft)).pipe(map(normalizeTask));
  }

  patchStatus(id: string, patch: StatusPatch): Observable<Task> {
    return this.mutate(this.http.patch<Task>(taskUrl(id), patch)).pipe(map(normalizeTask));
  }

  remove(id: string): Observable<void> {
    return this.mutate(this.http.delete<void>(taskUrl(id)));
  }

  /** Counts the request while it runs and reloads the list once the last one has settled. */
  private mutate<T>(request: Observable<T>): Observable<T> {
    return defer(() => {
      this.inFlight += 1;
      let succeeded = false;
      return request.pipe(
        tap(() => (succeeded = true)),
        finalize(() => {
          this.inFlight -= 1;
          this.stale ||= succeeded;
          if (this.inFlight === 0 && this.stale) {
            this.stale = false;
            this.tasks.reload();
          }
        }),
      );
    });
  }
}

function taskUrl(id: string): string {
  return `${API}/tasks/${encodeURIComponent(id)}`;
}

/** Narrows an `httpResource` to the {@link ReadResource} the port promises. */
function toReadResource<T>(ref: HttpResourceRef<T[]>): ReadResource<T[]> {
  const empty: T[] = [];
  return {
    // `value()` throws while the resource is in its error state; `hasValue()` is false then.
    value: computed(() => (ref.hasValue() ? ref.value() : empty)),
    isLoading: ref.isLoading,
    loaded: computed(() => {
      switch (ref.status()) {
        case 'resolved':
        case 'local':
          return true;
        case 'reloading':
          // A retry after a failure also reports `reloading`, but the failure is still recorded.
          return ref.error() === undefined;
        default:
          return false;
      }
    }),
    error: ref.error,
    reload: () => ref.reload(),
  };
}

/** Validates the list response, so a malformed body surfaces as a resource error. */
function parseTasks(body: unknown): Task[] {
  if (!Array.isArray(body)) {
    throw new TypeError('Expected the tasks endpoint to return an array');
  }
  return (body as Task[]).map(normalizeTask);
}

/**
 * A status change away from `done` sends `completedAt: null`, which a merging server stores as
 * `null`. The model has no such value (the key is simply absent), so the null is dropped here.
 */
function normalizeTask(task: Task): Task {
  if ((task.completedAt as string | null | undefined) !== null) {
    return task;
  }
  const copy: Task = { ...task };
  delete copy.completedAt;
  return copy;
}
