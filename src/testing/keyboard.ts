import { fireEvent } from '@testing-library/angular';

/**
 * Presses Escape on the element that has focus.
 *
 * user-event sends `key: 'Escape'` but leaves the deprecated `keyCode` at 0, and CDK and Material
 * still decide on `keyCode === 27` whether to close a dialog, a menu or a drawer.
 */
export function pressEscape(target: Element = document.activeElement ?? document.body): void {
  fireEvent.keyDown(target, { key: 'Escape', code: 'Escape', keyCode: 27 });
}
