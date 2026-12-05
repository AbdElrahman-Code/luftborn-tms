import { Provider } from '@angular/core';

import { HttpTaskGateway } from './http-task-gateway';
import { TaskGateway } from './task-gateway';

/**
 * Binds the {@link TaskGateway} port to its HTTP adapter. Add it to the application's providers
 * (after `provideHttpClient()`), or the store has no way to reach the API.
 */
export function provideTasksData(): Provider {
  return { provide: TaskGateway, useClass: HttpTaskGateway };
}
