import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { logger } from './app/core/logging/logger';

bootstrapApplication(App, appConfig).catch((error: unknown) =>
  logger.error('[main] the app failed to start', error),
);
