import { BreakpointObserver } from '@angular/cdk/layout';
import { inject, Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';

/** The phone breakpoint of docs/DESIGN.md section 8.7: narrower than 600px. */
export const PHONE_QUERY = '(max-width: 599.98px)';

/**
 * Whether the screen is a phone's width right now, following a window that is resized or turned.
 *
 * Use it for what CSS cannot change, such as an input of a Material component (a calendar that
 * opens as a dialog, a paginator without its page-size menu). Layout belongs in a media query.
 *
 * Call it in an injection context, such as a field initialiser.
 */
export function injectIsPhone(): Signal<boolean> {
  return toSignal(
    inject(BreakpointObserver)
      .observe(PHONE_QUERY)
      .pipe(map((state) => state.matches)),
    { initialValue: false },
  );
}
