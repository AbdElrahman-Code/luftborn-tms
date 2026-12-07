import { InteractivityChecker } from '@angular/cdk/a11y';
import { Provider } from '@angular/core';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';

/**
 * CDK decides whether an element can take focus partly from its size on screen. jsdom does no
 * layout, so every element has no size there and nothing counts as focusable: focus traps in
 * dialogs and drawers then cannot move focus anywhere.
 */
class JsdomInteractivityChecker extends InteractivityChecker {
  override isVisible(): boolean {
    return true;
  }
}

/**
 * Angular Material as a jsdom test can use it:
 *
 * - no enter and leave animations. jsdom has no animation events, so dialogs, menus and drawers
 *   would each take a timer tick or two to settle, and the animations are not what a test checks.
 *   Some components even finish closing only when the browser reports that an exit animation
 *   ended: a bottom sheet would stay open and never emit `afterDismissed`. With animations off,
 *   Material completes the transition itself;
 * - focus that works, see {@link JsdomInteractivityChecker}.
 */
export function provideMaterialTesting(): Provider[] {
  return [
    { provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } },
    { provide: InteractivityChecker, useClass: JsdomInteractivityChecker },
  ];
}
