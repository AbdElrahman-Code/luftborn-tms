import { BreakpointObserver, BreakpointState } from '@angular/cdk/layout';
import { Provider } from '@angular/core';
import { BehaviorSubject, distinctUntilChanged, map, Observable } from 'rxjs';

const WIDTH_CONDITION = /^\(\s*(min|max)-width:\s*([\d.]+)px\s*\)$/;

/** One `(min-width: Npx)`, `(max-width: Npx)` or other feature of a media query. */
function matchesCondition(condition: string, width: number): boolean {
  const match = WIDTH_CONDITION.exec(condition.trim());
  if (match) {
    const limit = Number(match[2]);
    return match[1] === 'min' ? width >= limit : width <= limit;
  }
  if (/width/i.test(condition)) {
    // A width in some form the fake cannot read, such as `(min-width: 60rem)`. Better to fail loudly
    // than to answer "no match" and leave the layout on the phone side whatever the test intends.
    throw new Error(
      `FakeBreakpointObserver only knows min-width and max-width in px, got "${condition.trim()}"`,
    );
  }
  return false;
}

/**
 * Whether a screen `width` pixels wide matches a media query, which may join conditions with
 * `and`. Only widths are simulated. Any other feature, such as the `(forced-colors: active)` that
 * CDK asks about or the `(orientation: portrait)` of the snack bar, answers "no match", as a
 * desktop browser with default settings would.
 */
function matchesQuery(query: string, width: number): boolean {
  return query
    .split(/\s+and\s+/i)
    .map((condition) => matchesCondition(condition, width))
    .every(Boolean);
}

function asList(value: string | readonly string[]): readonly string[] {
  return typeof value === 'string' ? [value] : value;
}

/**
 * Stands in for CDK's `BreakpointObserver` with a screen whose width the test sets. jsdom has no
 * `matchMedia`, so the real one answers "no match" to every query and the layout would stay on the
 * phone side whatever the test intends.
 *
 * ```ts
 * const screen = new FakeBreakpointObserver(1280);
 * providers: [provideFakeBreakpoints(screen)];
 * screen.setWidth(375); // the layout now answers to a phone
 * ```
 */
export class FakeBreakpointObserver implements Pick<BreakpointObserver, 'observe' | 'isMatched'> {
  private readonly widths: BehaviorSubject<number>;

  constructor(width: number) {
    this.widths = new BehaviorSubject(width);
  }

  setWidth(width: number): void {
    this.widths.next(width);
  }

  isMatched(value: string | readonly string[]): boolean {
    return this.stateAt(this.widths.value, value).matches;
  }

  observe(value: string | readonly string[]): Observable<BreakpointState> {
    return this.widths.pipe(
      map((width) => this.stateAt(width, value)),
      distinctUntilChanged((before, after) => before.matches === after.matches),
    );
  }

  private stateAt(width: number, value: string | readonly string[]): BreakpointState {
    const breakpoints = Object.fromEntries(
      asList(value).map((query) => [query, matchesQuery(query, width)]),
    );
    return { matches: Object.values(breakpoints).some(Boolean), breakpoints };
  }
}

export function provideFakeBreakpoints(observer: FakeBreakpointObserver): Provider {
  return { provide: BreakpointObserver, useValue: observer };
}
