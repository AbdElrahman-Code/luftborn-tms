import {
  EnvironmentProviders,
  inject,
  Injector,
  makeEnvironmentProviders,
  provideEnvironmentInitializer,
} from '@angular/core';

import { NEW_TASK_ACTION } from '@core/layout/new-task-action';
import { logger } from '@core/logging/logger';
import { ActivityFeed } from '@core/state/activity-feed';
import { DemoData } from '@core/state/demo-data';
import { provideTasksData } from './data/provide-tasks-data';
import { EMPTY_ORDER } from './domain/task-order';
import { writeOrder } from './state/order-storage';
import { TaskEventsService } from './state/task-events.service';

/**
 * Everything the tasks feature plugs into the app. Add it to `app.config.ts`, after
 * `provideHttpClient()`.
 *
 * - binds the `TaskGateway` port to its HTTP adapter (see {@link provideTasksData});
 * - binds core's {@link ActivityFeed} port to the feature's event log, for the bell's drawer;
 * - provides core's {@link NEW_TASK_ACTION}, for the sidebar's "New Task" button. The dialog
 *   service, and the store behind it, are loaded on the first press, so neither weighs on the
 *   initial bundle;
 * - forgets the dragged card order on "Reset demo data", even when no page of the feature has
 *   been opened yet (an open store also clears it, together with its own copy).
 *
 * Core declares the ports and the feature implements them, so the shell never imports a feature.
 */
export function provideTasks(): EnvironmentProviders {
  return makeEnvironmentProviders([
    provideTasksData(),
    { provide: ActivityFeed, useExisting: TaskEventsService },
    { provide: NEW_TASK_ACTION, useFactory: newTaskAction },
    provideEnvironmentInitializer(() => {
      inject(DemoData, { optional: true })?.onReset(() => writeOrder(EMPTY_ORDER));
    }),
  ]);
}

function newTaskAction(): () => void {
  const injector = inject(Injector);
  return () => {
    import('./task-dialog.service')
      .then(({ TaskDialogService }) => injector.get(TaskDialogService).open())
      .catch((error: unknown) => logger.error('[tasks] could not open the task form', error));
  };
}
