import { ChangeDetectionStrategy, Component, input } from '@angular/core';

let nextPanelId = 0;

/**
 * A white panel with an uppercase heading and, beside it, a count badge: the look of a column of
 * the board (docs/DESIGN.md 2 and 3.11), for pages that group something under a heading. What goes
 * inside is projected in below the heading.
 *
 * It is a labelled section, so a screen reader can jump to it by the name in its heading. The
 * heading is an `h2`: the page has the `h1`.
 */
@Component({
  selector: 'app-panel',
  template: `
    <section class="panel" [attr.aria-labelledby]="headingId">
      <header class="header">
        <h2 class="title" [id]="headingId">{{ heading() }}</h2>
        @if (count(); as count) {
          <span class="count">{{ count }}</span>
        }
      </header>
      <div class="body"><ng-content /></div>
    </section>
  `,
  styleUrl: './panel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Panel {
  /** What the panel holds, e.g. "Tasks by status". */
  readonly heading = input.required<string>();

  /** The number in the badge, already written for the language on screen; no badge without it. */
  readonly count = input<string>();

  protected readonly headingId = `app-panel-${nextPanelId++}`;
}
