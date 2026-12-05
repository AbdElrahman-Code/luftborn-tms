import { CdkScrollable } from '@angular/cdk/scrolling';

/**
 * jsdom has no `Element.scrollTo`, which CDK's scrollable calls, so scrolling a page to the top
 * throws there. This replaces the call with one that does nothing and hands back the spy: the
 * element that was scrolled is `spy.mock.contexts[n].getElementRef().nativeElement`. Undone by
 * `vi.restoreAllMocks()`.
 */
export function stubScrolling() {
  return vi.spyOn(CdkScrollable.prototype, 'scrollTo').mockImplementation(() => undefined);
}
