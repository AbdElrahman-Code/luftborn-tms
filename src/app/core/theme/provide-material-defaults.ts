import {
  EnvironmentProviders,
  inject,
  makeEnvironmentProviders,
  provideAppInitializer,
} from '@angular/core';
import { MatIconRegistry } from '@angular/material/icon';
import { MAT_SNACK_BAR_DEFAULT_OPTIONS, MatSnackBarConfig } from '@angular/material/snack-bar';

/**
 * CSS class of the self-hosted Material Symbols Outlined font (`material-symbols/outlined.css`,
 * loaded by the `styles` list in angular.json). `<mat-icon>name</mat-icon>` renders the ligature
 * called `name` in this font.
 */
export const ICON_FONT_SET_CLASS = 'material-symbols-outlined';

/** How long a snackbar stays, DESIGN 8.5. */
export const SNACK_BAR_DURATION_MS = 4000;

/**
 * App-wide Angular Material defaults.
 *
 * - Every `<mat-icon>` uses Material Symbols Outlined instead of the Google-hosted Material Icons
 *   that the library assumes. Set by an initializer, so it is in place before the first icon.
 * - Snackbars last 4 seconds and are announced politely: the library's default is `assertive`,
 *   which interrupts the screen reader for a message such as "Task created" (DESIGN 8.5).
 */
export function provideMaterialDefaults(): EnvironmentProviders {
  return makeEnvironmentProviders([
    provideAppInitializer(() => {
      inject(MatIconRegistry).setDefaultFontSetClass(ICON_FONT_SET_CLASS);
    }),
    {
      provide: MAT_SNACK_BAR_DEFAULT_OPTIONS,
      useValue: {
        duration: SNACK_BAR_DURATION_MS,
        politeness: 'polite',
      } satisfies MatSnackBarConfig,
    },
  ]);
}
