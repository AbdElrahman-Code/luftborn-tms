import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { Icon } from '../icon/icon';
import type { EmojiIconName } from '../icon/icons';

/**
 * "There is nothing here", with an optional hint and whatever action fits, projected in as content
 * (`<app-empty-state heading="No tasks"><button>Add task</button></app-empty-state>`).
 *
 * It is silent by default. Set `live` when it replaces content the user was looking at, such as
 * the board after a search with no results, so a screen reader announces the change.
 */
@Component({
  selector: 'app-empty-state',
  imports: [Icon],
  template: `
    @if (icon(); as icon) {
      <app-icon class="glyph" [name]="icon" />
    }
    <p class="heading">{{ heading() }}</p>
    @if (hint(); as text) {
      <p class="hint">{{ text }}</p>
    }
    <div class="actions"><ng-content /></div>
  `,
  styleUrl: './empty-state.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[attr.role]': "live() ? 'status' : null" },
})
export class EmptyState {
  /** What is missing, e.g. "No tasks". */
  readonly heading = input.required<string>();

  /** A second line that says what to do about it. */
  readonly hint = input<string>();

  /** An icon of the design (see `ICONS`), shown large above the heading. */
  readonly icon = input<EmojiIconName>();

  /** Announce the message politely when it appears. */
  readonly live = input(false);
}
