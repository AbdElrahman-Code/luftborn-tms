import { TestBed } from '@angular/core/testing';

import { NOW } from './clock';

describe('NOW', () => {
  afterEach(() => vi.useRealTimers());

  it('reads the real clock, fresh on every call', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 4, 12));
    const now = TestBed.inject(NOW);

    expect(now()).toEqual(new Date(2026, 11, 4, 12));

    vi.setSystemTime(new Date(2026, 11, 5, 9));
    expect(now()).toEqual(new Date(2026, 11, 5, 9));
  });

  it('can be replaced by a fixed moment, which is how tests word dates', () => {
    const fixed = new Date(2026, 0, 1);
    TestBed.configureTestingModule({ providers: [{ provide: NOW, useValue: () => fixed }] });

    expect(TestBed.inject(NOW)()).toBe(fixed);
  });
});
