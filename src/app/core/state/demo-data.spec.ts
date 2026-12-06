import {
  createEnvironmentInjector,
  DestroyRef,
  EnvironmentInjector,
  Injectable,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { DemoData } from './demo-data';

@Injectable({ providedIn: 'root' })
class FakeDemoData extends DemoData {
  readonly restored = vi.fn();

  protected override restore(): void {
    this.restored();
  }
}

describe('DemoData', () => {
  let demo: FakeDemoData;

  beforeEach(() => {
    demo = TestBed.inject(FakeDemoData);
  });

  afterEach(() => vi.restoreAllMocks());

  it('restores the data, counts the reset, then tells the listeners in the order they registered', () => {
    const calls: string[] = [];
    demo.restored.mockImplementation(() => calls.push(`restore v${demo.version()}`));
    TestBed.runInInjectionContext(() => {
      demo.onReset(() => calls.push(`first v${demo.version()}`));
      demo.onReset(() => calls.push(`second v${demo.version()}`));
    });

    demo.reset();

    expect(calls).toEqual(['restore v0', 'first v1', 'second v1']);
  });

  it('keeps telling the other listeners when one of them throws', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const after = vi.fn();
    TestBed.runInInjectionContext(() => {
      demo.onReset(() => {
        throw new Error('boom');
      });
      demo.onReset(after);
    });

    demo.reset();

    expect(after).toHaveBeenCalledOnce();
    expect(error).toHaveBeenCalledWith('[demo-data] a reset listener failed', expect.any(Error));
  });

  it('stops telling a listener once its owner is destroyed', () => {
    const listener = vi.fn();
    const owner = createEnvironmentInjector([], TestBed.inject(EnvironmentInjector));
    demo.onReset(listener, owner.get(DestroyRef));

    demo.reset();
    owner.destroy();
    demo.reset();

    expect(listener).toHaveBeenCalledOnce();
    expect(demo.version()).toBe(2);
  });
});
