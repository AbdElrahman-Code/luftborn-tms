import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { delayedFlag } from './delayed-flag';

describe('delayedFlag', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  /** Creates the flag in an injection context, as a component would. */
  function setup(delayMs?: number): {
    source: ReturnType<typeof signal<boolean>>;
    flag: () => boolean;
  } {
    const source = signal(false);
    const flag = TestBed.runInInjectionContext(() => delayedFlag(source, delayMs));
    TestBed.tick();
    return { source, flag };
  }

  /** Lets the effect see the source's new value. */
  const set = (source: ReturnType<typeof signal<boolean>>, value: boolean): void => {
    source.set(value);
    TestBed.tick();
  };

  it('is off while the source is off', () => {
    const { flag } = setup();

    vi.advanceTimersByTime(10_000);

    expect(flag()).toBe(false);
  });

  it('turns on only once the source has been on for 300ms', () => {
    const { source, flag } = setup();

    set(source, true);
    vi.advanceTimersByTime(299);
    expect(flag()).toBe(false);

    vi.advanceTimersByTime(1);
    expect(flag()).toBe(true);
  });

  it('waits for the delay it is given', () => {
    const { source, flag } = setup(1000);

    set(source, true);
    vi.advanceTimersByTime(999);
    expect(flag()).toBe(false);

    vi.advanceTimersByTime(1);
    expect(flag()).toBe(true);
  });

  it('never turns on when the source goes off first, and leaves no timer behind', () => {
    const { source, flag } = setup();

    set(source, true);
    vi.advanceTimersByTime(200);
    set(source, false);

    expect(vi.getTimerCount()).toBe(0);
    vi.advanceTimersByTime(10_000);
    expect(flag()).toBe(false);
  });

  it('turns off at once when the source goes off', () => {
    const { source, flag } = setup();
    set(source, true);
    vi.advanceTimersByTime(300);
    expect(flag()).toBe(true);

    set(source, false);

    expect(flag()).toBe(false);
  });

  it('starts counting again from zero each time the source turns on', () => {
    const { source, flag } = setup();

    set(source, true);
    vi.advanceTimersByTime(250);
    set(source, false);
    set(source, true);
    vi.advanceTimersByTime(250);
    expect(flag()).toBe(false);

    vi.advanceTimersByTime(50);
    expect(flag()).toBe(true);
  });

  it('clears its pending timer when its owner is destroyed', () => {
    const { source } = setup();
    set(source, true);
    expect(vi.getTimerCount()).toBe(1);

    TestBed.resetTestingModule();

    expect(vi.getTimerCount()).toBe(0);
  });
});
