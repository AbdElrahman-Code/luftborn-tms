import { inject, Injector } from '@angular/core';

/** How long a snackbar stays, DESIGN 8.5. */
export const SNACK_BAR_DURATION_MS = 4000;

/**
 * The app's own class on every snackbar's overlay pane, so a style can react to a snackbar being on
 * screen without reaching into Material's internal class names (the phone's floating button steps
 * up over it).
 */
export const SNACK_BAR_PANEL_CLASS = 'tms-snack-bar';

/** Shows `message`, with an optional action button, and resolves once it is on screen. */
export type OpenSnackBar = (message: string, action?: string) => Promise<void>;

/**
 * Returns a function that shows a snackbar, loading Material's snack-bar code on the first call.
 *
 * `MatSnackBar` drags in Material's button and icon button through its built-in message component
 * (about 50 kB). Nothing on the first screen needs a snackbar, so a static import would only slow
 * down the first load. Every snackbar lasts 4 seconds, carries the app's panel class and is
 * announced politely: Material's default is `assertive`, which interrupts the screen reader for a
 * message such as "Task created" (DESIGN 8.5).
 *
 * Call it in an injection context; the function it returns may be called anywhere.
 */
export function injectOpenSnackBar(): OpenSnackBar {
  const injector = inject(Injector);
  return async (message, action) => {
    const { MatSnackBar } = await import('@angular/material/snack-bar');
    injector.get(MatSnackBar).open(message, action, {
      duration: SNACK_BAR_DURATION_MS,
      politeness: 'polite',
      panelClass: SNACK_BAR_PANEL_CLASS,
    });
  };
}
