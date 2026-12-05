import { Observable } from 'rxjs';

import { Assignee, Statistic, Task, TaskDraft, TaskStatus } from '../domain/task';
import { ReadResource } from './read-resource';

/** Body of a status change. `completedAt` is `null` to tell the server to clear it. */
export interface StatusPatch {
  readonly status: TaskStatus;
  readonly completedAt: string | null;
}

/**
 * The port through which the feature reads and writes tasks (Dependency Inversion).
 *
 * The store and everything above it depend on this abstract class and know nothing about HTTP,
 * URLs or `httpResource`. {@link HttpTaskGateway} is the production adapter; swapping it for a
 * WebSocket or IndexedDB adapter touches no state or UI code, and tests plug in an in-memory
 * fake instead of intercepting requests. The class doubles as the DI token.
 *
 * Contract for adapters:
 * - Reads are {@link ReadResource}s that load on their own and reload on demand.
 * - Mutations are cold: nothing happens until the returned observable is subscribed to, and they
 *   emit the saved task (nothing for `remove`) before completing. Failures arrive as errors.
 * - After a successful mutation the adapter refreshes the reads it made stale.
 */
export abstract class TaskGateway {
  /** Every task. */
  abstract readonly tasks: ReadResource<readonly Task[]>;

  /** Everyone a task can be assigned to. */
  abstract readonly users: ReadResource<readonly Assignee[]>;

  /** The API's headline numbers; only their change text is shown, the counts are computed. */
  abstract readonly statistics: ReadResource<readonly Statistic[]>;

  /** Creates a task; the server assigns `id`, `createdAt` and `updatedAt`. */
  abstract create(draft: TaskDraft): Observable<Task>;

  /** Replaces the editable fields of a task. */
  abstract update(id: string, draft: TaskDraft): Observable<Task>;

  /** Changes only the workflow state (and `completedAt` with it). */
  abstract patchStatus(id: string, patch: StatusPatch): Observable<Task>;

  /** Deletes a task. */
  abstract remove(id: string): Observable<void>;
}
