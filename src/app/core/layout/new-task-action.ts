import { InjectionToken } from '@angular/core';

/**
 * What the sidebar's "New Task" button does. The shell is in core and may not import a feature,
 * so the tasks feature provides this in `provideTasks()`; the composition root wires the two.
 * Without a provider the button is not shown.
 */
export const NEW_TASK_ACTION = new InjectionToken<() => void>('NEW_TASK_ACTION');
