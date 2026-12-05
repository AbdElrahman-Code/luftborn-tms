import { InjectionToken } from '@angular/core';

/**
 * The current moment, as a function so every read is fresh. Components that word relative dates
 * ("due tomorrow") read it from here instead of calling `new Date()`, which lets a test provide a
 * fixed clock: `{ provide: NOW, useValue: () => new Date(2026, 11, 4, 12) }`.
 */
export const NOW = new InjectionToken<() => Date>('NOW', {
  providedIn: 'root',
  factory: () => () => new Date(),
});
