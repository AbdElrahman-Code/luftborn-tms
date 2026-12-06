import { EnvironmentProviders, makeEnvironmentProviders } from '@angular/core';
import { MAT_SNACK_BAR_DEFAULT_OPTIONS, MatSnackBarConfig } from '@angular/material/snack-bar';

/** How long a snackbar stays, DESIGN 8.5. */
export const SNACK_BAR_DURATION_MS = 4000;

/**
 * The app's own class on every snackbar's overlay pane, so a style can react to a snackbar being on
 * screen without reaching into Material's internal class names (the phone's floating button steps
 * up over it).
 */
export const SNACK_BAR_PANEL_CLASS = 'tms-snack-bar';

/**
 * App-wide Angular Material defaults: snackbars last 4 seconds, carry the app's panel class, and
 * are announced politely. The library's default is `assertive`, which interrupts the screen reader
 * for a message such as "Task created" (DESIGN 8.5).
 */
export function provideMaterialDefaults(): EnvironmentProviders {
  return makeEnvironmentProviders([
    {
      provide: MAT_SNACK_BAR_DEFAULT_OPTIONS,
      useValue: {
        duration: SNACK_BAR_DURATION_MS,
        politeness: 'polite',
        panelClass: SNACK_BAR_PANEL_CLASS,
      } satisfies MatSnackBarConfig,
    },
  ]);
}
