import { fireEvent } from '@testing-library/angular';

/**
 * Presses Escape on the element that has focus.
 *
 * user-event sends `key: 'Escape'` but leaves the deprecated `keyCode` at 0, and CDK and Material
 * still decide on `keyCode === 27` whether to close a dialog, a menu or a drawer.
 *
 * Returns `false` when a handler called `preventDefault()`, that is, when the browser would not
 * do its own thing with the key, such as clearing a search field.
 */
export function pressEscape(target: Element = document.activeElement ?? document.body): boolean {
  return fireEvent.keyDown(target, { key: 'Escape', code: 'Escape', keyCode: 27 });
}
