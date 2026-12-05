import { BreakpointObserver, BreakpointState } from '@angular/cdk/layout';
import { TestBed } from '@angular/core/testing';
import { BehaviorSubject, Observable } from 'rxjs';

import { injectIsPhone, PHONE_QUERY } from './is-phone';

describe('injectIsPhone', () => {
  let state: BehaviorSubject<BreakpointState>;
  const observe = vi.fn<(query: string) => Observable<BreakpointState>>(() => state);

  const phoneState = (matches: boolean): BreakpointState => ({
    matches,
    breakpoints: { [PHONE_QUERY]: matches },
  });

  beforeEach(() => {
    state = new BehaviorSubject(phoneState(false));
    observe.mockClear();
    TestBed.configureTestingModule({
      providers: [{ provide: BreakpointObserver, useValue: { observe } }],
    });
  });

  it('asks for screens narrower than 600px', () => {
    TestBed.runInInjectionContext(() => injectIsPhone());

    expect(observe).toHaveBeenCalledWith('(max-width: 599.98px)');
  });

  it('follows the screen as it changes size', () => {
    const phone = TestBed.runInInjectionContext(() => injectIsPhone());
    expect(phone()).toBe(false);

    state.next(phoneState(true));
    expect(phone()).toBe(true);

    state.next(phoneState(false));
    expect(phone()).toBe(false);
  });

  it('is true from the start on a phone', () => {
    state = new BehaviorSubject(phoneState(true));

    expect(TestBed.runInInjectionContext(() => injectIsPhone())()).toBe(true);
  });
});
