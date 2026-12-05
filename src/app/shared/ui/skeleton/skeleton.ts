import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * A grey placeholder block that pulses, standing in for content that is still loading.
 *
 * Compose several to mimic the layout that will replace them. It carries no meaning of its own, so
 * it is hidden from assistive technology: mark the surrounding container `aria-busy` instead. The
 * pulse animates opacity only and stops under `prefers-reduced-motion`.
 */
@Component({
  selector: 'app-skeleton',
  template: '',
  styleUrl: './skeleton.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    'aria-hidden': 'true',
    '[style.inline-size]': 'width()',
    '[style.block-size]': 'height()',
    '[style.border-radius]': 'radius()',
  },
})
export class Skeleton {
  /** Any CSS length. */
  readonly width = input('100%');
  readonly height = input('1rem');
  readonly radius = input('4px');
}
