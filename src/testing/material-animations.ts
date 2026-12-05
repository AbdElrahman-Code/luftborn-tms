import { MATERIAL_ANIMATIONS } from '@angular/material/core';

/**
 * Turns Angular Material's animations off in a test.
 *
 * Some components finish closing only when the browser reports that an exit animation ended, and
 * jsdom never does. A bottom sheet, for one, would stay open and never emit `afterDismissed`.
 * With animations off, Material completes the transition itself.
 */
export function provideNoMaterialAnimations(): {
  provide: typeof MATERIAL_ANIMATIONS;
  useValue: { animationsDisabled: true };
} {
  return { provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } };
}
