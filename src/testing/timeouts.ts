/**
 * Time allowed for a test that renders Angular Material in jsdom. The first render of a file
 * compiles the component and its styles, which takes seconds on a busy machine, and Vitest's
 * default of 5 seconds then fails a test that is only slow, not wrong.
 */
export const UI_TEST_TIMEOUT_MS = 20_000;
