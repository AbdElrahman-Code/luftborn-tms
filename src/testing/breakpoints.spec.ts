import { FakeBreakpointObserver } from './breakpoints';

describe('FakeBreakpointObserver', () => {
  it('matches min-width and max-width against the width of the screen', () => {
    const screen = new FakeBreakpointObserver(960);

    expect(screen.isMatched('(min-width: 960px)')).toBe(true);
    expect(screen.isMatched('(min-width: 961px)')).toBe(false);
    expect(screen.isMatched('(max-width: 960px)')).toBe(true);
    expect(screen.isMatched('(max-width: 959.98px)')).toBe(false);
  });

  it('matches a range written as conditions joined with "and"', () => {
    const range = '(min-width: 600px) and (max-width: 959.98px)';

    expect(new FakeBreakpointObserver(768).isMatched(range)).toBe(true);
    expect(new FakeBreakpointObserver(375).isMatched(range)).toBe(false);
    expect(new FakeBreakpointObserver(1280).isMatched(range)).toBe(false);
  });

  it('matches a list of queries when any one of them matches, and says which', () => {
    const screen = new FakeBreakpointObserver(375);

    const state = screen.observe(['(max-width: 599.98px)', '(min-width: 960px)']);
    let seen: unknown;
    state.subscribe((value) => (seen = value));

    expect(seen).toEqual({
      matches: true,
      breakpoints: { '(max-width: 599.98px)': true, '(min-width: 960px)': false },
    });
  });

  it('tells the subscribers when the width changes, but only when the answer changes', () => {
    const screen = new FakeBreakpointObserver(1280);
    const answers: boolean[] = [];
    screen.observe('(min-width: 960px)').subscribe((state) => answers.push(state.matches));

    screen.setWidth(1920);
    screen.setWidth(375);
    screen.setWidth(320);
    screen.setWidth(960);

    expect(answers).toEqual([true, false, true]);
  });

  it('answers "no match" to what is not about width, as a browser with default settings does', () => {
    const screen = new FakeBreakpointObserver(1280);

    expect(screen.isMatched('(forced-colors: active)')).toBe(false);
    expect(screen.isMatched('(prefers-reduced-motion: reduce)')).toBe(false);
    expect(screen.isMatched('(max-width: 1280px) and (orientation: portrait)')).toBe(false);
  });

  it('refuses a width that it cannot read, instead of guessing', () => {
    const screen = new FakeBreakpointObserver(1280);

    expect(() => screen.isMatched('(min-width: 60rem)')).toThrow(
      /only knows min-width and max-width/,
    );
    expect(() => screen.isMatched('(width >= 960px)')).toThrow(
      /only knows min-width and max-width/,
    );
  });
});
