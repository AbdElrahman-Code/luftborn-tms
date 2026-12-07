import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { Icon } from '@shared/ui/icon/icon';
import type { EmojiIconName } from '@shared/ui/icon/icons';
import { Skeleton } from '@shared/ui/skeleton/skeleton';

/** Which of Figma's four cards this is; each has its own glyph, sizes and colours (DESIGN 3.7). */
export type StatKind = 'total' | 'completed' | 'in-progress' | 'overdue';

/** How the change line reads: good news is green, bad news red, no change grey. */
export type StatTone = 'positive' | 'negative' | 'neutral';

/**
 * One statistic card of the dashboard (DESIGN 3.7): a glyph and a label, the number, and a line
 * that says how it changed. It shows what it is given and knows no store; the dashboard, analytics
 * and team pages compute the numbers, so their stat rows look the same by construction.
 *
 * While the number is loading it is a skeleton, and when it is unknown a dash.
 */
@Component({
  selector: 'app-stat-card',
  imports: [Icon, Skeleton],
  template: `
    <p class="label">
      <app-icon class="glyph" [name]="icon()" />
      <span>{{ label() }}</span>
    </p>
    <p class="value">
      @if (loading()) {
        <app-skeleton width="3ch" height="var(--tms-stat-value-line-height)" />
      } @else {
        {{ value() ?? '—' }}
      }
    </p>
    <p class="change" [attr.data-tone]="tone()">{{ change() }}</p>
  `,
  styleUrl: './stat-card.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[attr.data-kind]': 'kind()', '[attr.aria-busy]': "loading() ? 'true' : null" },
})
export class StatCard {
  readonly kind = input.required<StatKind>();
  /** The card's icon, from Figma. */
  readonly icon = input.required<EmojiIconName>();
  readonly label = input.required<string>();
  /** The number; `undefined` when it could not be loaded. */
  readonly value = input<string>();
  /** The change line, e.g. "+12 this week". */
  readonly change = input('');
  readonly tone = input<StatTone>('neutral');
  readonly loading = input(false);
}
