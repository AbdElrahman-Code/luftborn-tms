import { DestroyRef, inject, signal } from '@angular/core';

import { logger } from '@core/logging/logger';

/**
 * The port behind "Reset demo data": puts the app's data back where a first visit finds it.
 *
 * Core declares it and the demo backend implements it (`DemoDataService` in `mock-backend/`, bound
 * by `provideMockApi()`). Neither the settings page nor a feature imports the backend: the page
 * calls {@link DemoData.reset}, and whatever keeps data of its own on the client (the tasks
 * feature's card order, its activity log, its loaded list) registers with {@link DemoData.onReset}.
 * With a real API nothing provides the port, and the reset simply is not offered.
 */
export abstract class DemoData {
  private readonly resets = signal(0);
  private readonly listeners = new Set<() => void>();

  /** How many times the data has been reset. A loader can read it to fetch again after a reset. */
  readonly version = this.resets.asReadonly();

  /**
   * Restores the demo data, then tells every listener, in the order they registered. A listener
   * that throws does not stop the others.
   */
  reset(): void {
    this.restore();
    this.resets.update((count) => count + 1);
    for (const listener of [...this.listeners]) {
      try {
        listener();
      } catch (error) {
        logger.error('[demo-data] a reset listener failed', error);
      }
    }
  }

  /**
   * Runs `listener` after every reset, until `destroyRef` is destroyed.
   *
   * @param destroyRef Defaults to the caller's, so call it in an injection context or pass one.
   */
  onReset(listener: () => void, destroyRef: DestroyRef = inject(DestroyRef)): void {
    this.listeners.add(listener);
    destroyRef.onDestroy(() => this.listeners.delete(listener));
  }

  /** Puts the stored data back to the seed and drops anything cached from before. */
  protected abstract restore(): void;
}
