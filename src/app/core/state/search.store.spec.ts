import { TestBed } from '@angular/core/testing';

import { SEARCH_DEBOUNCE_MS, SearchStore } from './search.store';

describe('SearchStore', () => {
  let store: SearchStore;

  /** Types into the box, the way the header does, and lets the store notice. */
  function type(text: string): void {
    store.query.set(text);
    TestBed.tick();
  }

  beforeEach(() => {
    vi.useFakeTimers();
    store = TestBed.inject(SearchStore);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('waits 250 ms', () => {
    expect(SEARCH_DEBOUNCE_MS).toBe(250);
  });

  it('starts empty', () => {
    TestBed.tick();
    vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS);

    expect(store.query()).toBe('');
    expect(store.debouncedQuery()).toBe('');
  });

  it('shows what is typed at once, but filters only after typing paused', () => {
    type('bug');

    expect(store.query()).toBe('bug');
    expect(store.debouncedQuery()).toBe('');

    vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS - 1);
    expect(store.debouncedQuery()).toBe('');

    vi.advanceTimersByTime(1);
    expect(store.debouncedQuery()).toBe('bug');
  });

  it('starts the wait again with every keystroke and applies only the last text', () => {
    type('b');
    vi.advanceTimersByTime(200);
    type('bu');
    vi.advanceTimersByTime(200);
    type('bug');
    vi.advanceTimersByTime(200);

    expect(store.query()).toBe('bug');
    expect(store.debouncedQuery()).toBe('');

    vi.advanceTimersByTime(50);
    expect(store.debouncedQuery()).toBe('bug');
  });

  it('leaves out the spaces around the text', () => {
    type('  login page  ');
    vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS);

    expect(store.query()).toBe('  login page  ');
    expect(store.debouncedQuery()).toBe('login page');
  });

  it('treats a box with only spaces as empty', () => {
    type('bug');
    vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS);
    type('   ');
    vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS);

    expect(store.debouncedQuery()).toBe('');
  });

  it('empties the box, and the filters follow at once', () => {
    type('bug');
    vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS);

    store.clear();

    expect(store.query()).toBe('');
    expect(store.debouncedQuery()).toBe('');

    // The pending debounce of the cleared box must not bring an old text back.
    TestBed.tick();
    vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS);
    expect(store.debouncedQuery()).toBe('');
  });

  it('clears a search that is still waiting for its pause', () => {
    type('bug');

    store.clear();
    TestBed.tick();
    vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS);

    expect(store.query()).toBe('');
    expect(store.debouncedQuery()).toBe('');
  });

  it('sets the box and applies the text at once, trimmed', () => {
    store.set('  login ');

    expect(store.query()).toBe('  login ');
    expect(store.debouncedQuery()).toBe('login');
  });
});
