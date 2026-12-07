import { Injectable } from '@angular/core';
import {
  InMemoryBackendConfigArgs,
  InMemoryDbService,
  ParsedRequestUrl,
  RequestInfo,
  RequestInfoUtilities,
  ResponseOptions,
  STATUS,
  isSuccess,
} from 'angular-in-memory-web-api';
import { Observable } from 'rxjs';

import { logger } from '@core/logging/logger';
import type { Assignee, Statistic, Task, TaskDraft } from '@features/tasks';
import { createSeedTasks, STATISTICS_SEED, USERS_SEED } from './seed-data';

/** localStorage key holding the persisted tasks. Bump the suffix when the stored shape changes. */
export const MOCK_DB_STORAGE_KEY = 'tms.db.v1';

/**
 * Options for the in-memory backend. `passThruUnknownUrl` lets requests outside `api/`, such as the
 * Transloco JSON files, reach the real server instead of 404-ing inside the mock.
 */
export const MOCK_API_CONFIG: InMemoryBackendConfigArgs = {
  apiBase: 'api/',
  delay: 400,
  passThruUnknownUrl: true,
};

/** The database handed to the backend; each key is a REST collection served under `api/`. */
export interface MockDb {
  tasks: Task[];
  users: Assignee[];
  statistics: Statistic[];
}

/** What is stored under {@link MOCK_DB_STORAGE_KEY}: only tasks are editable by users. */
interface PersistedDb {
  tasks: Task[];
}

/** Id prefix per collection, producing ids such as `task-018`. */
const ID_PREFIXES: Partial<Record<string, string>> = {
  tasks: 'task',
  users: 'user',
  statistics: 'stat',
};

/**
 * Mock REST backend for `HttpClient`, built on angular-in-memory-web-api.
 *
 * - `GET api/tasks|users|statistics[/:id]` use the library's collection handling.
 * - `POST|PUT|PATCH|DELETE api/tasks[/:id]` are implemented here: the library has no PATCH, and the
 *   server owns `id`, `createdAt`, `updatedAt` and `completedAt` (stamped when a task becomes
 *   `done`, removed when it leaves `done`).
 * - Every successful task mutation is written to localStorage, so a reviewer's edits survive a
 *   refresh. Call {@link InMemoryDataService.resetDb} to go back to the seed.
 *
 * Failed requests reject with a plain `{ status, statusText, url, body }` object (not an
 * `HttpErrorResponse`); the HTTP interceptors account for that.
 */
@Injectable()
export class InMemoryDataService implements InMemoryDbService {
  /** The object the backend mutates in place. Kept so changes can be persisted and reset. */
  private db: MockDb | undefined;

  /**
   * Builds the database from the persisted tasks when there are any, otherwise from the seed.
   * Always returns fresh copies: the backend mutates the arrays and items in place.
   *
   * The seeded tasks get their dates moved onto today (see {@link createSeedTasks}); persisted
   * tasks are user data and are served exactly as stored.
   *
   * Users are always derived from the seed, so deleting someone's last task never removes them
   * from the assignee list.
   */
  createDb(): MockDb {
    this.db = {
      tasks: this.readPersistedTasks() ?? createSeedTasks(),
      users: structuredClone(USERS_SEED),
      statistics: structuredClone(STATISTICS_SEED.statistics),
    };
    return this.db;
  }

  /**
   * Forgets every persisted change and restores the seed in the live database, with its dates
   * moved onto today. Callers that cache HTTP responses must clear their cache too, or they will
   * keep serving the old list.
   */
  resetDb(): void {
    try {
      localStorage.removeItem(MOCK_DB_STORAGE_KEY);
    } catch (error) {
      logger.warn('[mock-api] could not clear the persisted database', error);
    }
    if (this.db) {
      this.db.tasks.splice(0, this.db.tasks.length, ...createSeedTasks());
    }
  }

  /**
   * Keeps the mock to `api/*`. The library's own parser skips the first path segment, whatever it
   * is, and reads the next one as the collection, so `i18n/tasks/en.json` would be taken for the
   * `tasks` collection and answered with a 404 instead of reaching the network. Any URL outside
   * `api/` gets an empty collection name, which `passThruUnknownUrl` forwards to the real server.
   *
   * @returns `undefined` for `api/*`, which tells the library to parse the URL itself.
   */
  parseRequestUrl(url: string, utils: RequestInfoUtilities): ParsedRequestUrl | undefined {
    return url.startsWith(MOCK_API_CONFIG.apiBase ?? 'api/')
      ? undefined
      : { ...utils.parseRequestUrl(url), collectionName: '' };
  }

  /** `task-018`-style ids: one past the highest existing number. The library only does numbers. */
  genId(collection: readonly { id: string }[], collectionName: string): string {
    const prefix = ID_PREFIXES[collectionName] ?? collectionName;
    const pattern = new RegExp(`^${prefix}-(\\d+)$`);
    const highest = collection.reduce(
      (max, { id }) => Math.max(max, Number(pattern.exec(id)?.[1] ?? 0)),
      0,
    );
    return `${prefix}-${String(highest + 1).padStart(3, '0')}`;
  }

  // The four methods below are the library's "HTTP method overrides": it calls the method named
  // after the request's HTTP verb, and falls back to its own handling when `undefined` comes back.

  post(info: RequestInfo): Observable<unknown> | undefined {
    return this.handleTaskMutation(info, (i) => this.createTask(i));
  }

  put(info: RequestInfo): Observable<unknown> | undefined {
    return this.handleTaskMutation(info, (i) => this.updateTask(i, 'replace'));
  }

  patch(info: RequestInfo): Observable<unknown> | undefined {
    return this.handleTaskMutation(info, (i) => this.updateTask(i, 'merge'));
  }

  delete(info: RequestInfo): Observable<unknown> | undefined {
    return this.handleTaskMutation(info, (i) => this.deleteTask(i));
  }

  private handleTaskMutation(
    info: RequestInfo,
    handler: (info: RequestInfo) => ResponseOptions,
  ): Observable<unknown> | undefined {
    if (info.collectionName !== 'tasks') {
      return undefined;
    }
    return info.utils.createResponse$(() => {
      const response = handler(info);
      if (isSuccess(response.status ?? 0)) {
        this.persist();
      }
      return response;
    });
  }

  private createTask({ collection, headers, req, utils }: RequestInfo): ResponseOptions {
    const draft: Partial<TaskDraft> = utils.getJsonBody(req);
    if (!isRecord(draft)) {
      return errorResponse(STATUS.BAD_REQUEST, 'Request body must be a JSON object');
    }

    const now = new Date().toISOString();
    const task = withCompletedAt(
      {
        ...(draft as TaskDraft),
        id: this.genId(collection, 'tasks'),
        createdAt: now,
        updatedAt: now,
      },
      undefined,
      now,
    );
    collection.push(task);
    return { status: STATUS.CREATED, headers, body: structuredClone(task) };
  }

  /**
   * PUT replaces the stored task, PATCH merges into it. Neither can change `id` or `createdAt`;
   * both refresh `updatedAt` and keep `completedAt` in step with `status` (see
   * {@link withCompletedAt}).
   */
  private updateTask(
    { collection, headers, id, req, utils }: RequestInfo,
    mode: 'replace' | 'merge',
  ): ResponseOptions {
    const tasks: Task[] = collection;
    const index = tasks.findIndex((task) => task.id === id);
    if (index === -1) {
      return errorResponse(STATUS.NOT_FOUND, `'tasks' item with id='${id}' not found`);
    }

    const changes: Partial<Task> = utils.getJsonBody(req);
    if (!isRecord(changes)) {
      return errorResponse(STATUS.BAD_REQUEST, 'Request body must be a JSON object');
    }
    if (changes.id !== undefined && changes.id !== id) {
      return errorResponse(STATUS.BAD_REQUEST, `Body id '${changes.id}' does not match URL id`);
    }

    const current = tasks[index];
    const now = new Date().toISOString();
    const updated = withCompletedAt(
      {
        ...(mode === 'merge' ? current : {}),
        ...changes,
        id: current.id,
        createdAt: current.createdAt,
        updatedAt: now,
      } as Task,
      current,
      now,
    );
    tasks[index] = updated;
    return { status: STATUS.OK, headers, body: structuredClone(updated) };
  }

  private deleteTask({ collection, headers, id }: RequestInfo): ResponseOptions {
    const tasks: Task[] = collection;
    const index = tasks.findIndex((task) => task.id === id);
    if (index === -1) {
      return errorResponse(STATUS.NOT_FOUND, `'tasks' item with id='${id}' not found`);
    }
    tasks.splice(index, 1);
    return { status: STATUS.NO_CONTENT, headers };
  }

  /** Returns the persisted tasks, or `undefined` when nothing usable is stored. */
  private readPersistedTasks(): Task[] | undefined {
    try {
      const raw = localStorage.getItem(MOCK_DB_STORAGE_KEY);
      if (raw === null) {
        return undefined;
      }
      const stored: unknown = JSON.parse(raw);
      if (isRecord(stored) && isTaskList(stored['tasks'])) {
        return stored['tasks'];
      }
      logger.warn('[mock-api] ignoring persisted database with an unexpected shape');
    } catch (error) {
      logger.warn('[mock-api] ignoring unreadable persisted database', error);
    }
    return undefined;
  }

  /** Best effort: a full or unavailable localStorage must never break the mock API. */
  private persist(): void {
    if (!this.db) {
      return;
    }
    try {
      const persisted: PersistedDb = { tasks: this.db.tasks };
      localStorage.setItem(MOCK_DB_STORAGE_KEY, JSON.stringify(persisted));
    } catch (error) {
      logger.warn('[mock-api] could not persist the database', error);
    }
  }
}

/**
 * Applies the server-owned `completedAt` rule to a task about to be stored; whatever `completedAt`
 * the client sent is ignored, exactly like `createdAt`.
 *
 * - Not done: `completedAt` is removed, so reopening a task clears it.
 * - Done and already done before (with a timestamp): the earlier `completedAt` is kept, so editing
 *   a finished task does not move its completion date.
 * - Done, but it was not done before (it was just completed, or created done), or it has no
 *   timestamp to keep: `completedAt` is `now`, which keeps "done implies completedAt" true.
 *
 * @param task The task as it is about to be stored.
 * @param previous The stored task it replaces, or `undefined` for a new task.
 * @param now The ISO timestamp of the request.
 */
function withCompletedAt(task: Task, previous: Task | undefined, now: string): Task {
  const result: Task = { ...task };
  delete result.completedAt;
  if (task.status === 'done') {
    result.completedAt =
      previous?.status === 'done' && previous.completedAt ? previous.completedAt : now;
  }
  return result;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isTaskList(value: unknown): value is Task[] {
  return (
    Array.isArray(value) && value.every((item) => isRecord(item) && typeof item['id'] === 'string')
  );
}

/** Same body shape as the library's own errors (`{ error: message }`). */
function errorResponse(status: number, message: string): ResponseOptions {
  return { status, body: { error: message } };
}
