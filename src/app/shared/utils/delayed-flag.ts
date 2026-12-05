import { effect, signal, Signal } from '@angular/core';

/**
 * A flag that turns on only after `source` has been `true` for `delayMs`, and off as soon as
 * `source` is `false` again.
 *
 * Use it to show a skeleton only when loading takes noticeable time (300ms by default): a
 * response that arrives sooner never flashes a skeleton. The pending timer is cleared whenever
 * `source` goes back to `false` and when the owner is destroyed, so it can never fire late.
 *
 * Call it in an injection context, such as a field initialiser or a constructor.
 *
 * @example protected readonly showSkeleton = delayedFlag(this.store.loading);
 */
export function delayedFlag(source: Signal<boolean>, delayMs = 300): Signal<boolean> {
  const flag = signal(false);

  effect((onCleanup) => {
    if (!source()) {
      flag.set(false);
      return;
    }
    const timer = setTimeout(() => flag.set(true), delayMs);
    onCleanup(() => clearTimeout(timer));
  });

  return flag.asReadonly();
}
