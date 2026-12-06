import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';

import { EMOJI } from '../icon/emoji';

/**
 * An inline error with a retry button. The host is an alert, so a screen reader reads the message
 * the moment the banner appears. The texts come in as inputs: the banner knows no language.
 */
@Component({
  selector: 'app-error-banner',
  imports: [MatButtonModule],
  template: `
    <span class="glyph" aria-hidden="true">{{ glyph }}</span>
    <p class="message">{{ message() }}</p>
    <button mat-button type="button" class="retry" (click)="retry.emit()">
      {{ retryLabel() }}
    </button>
  `,
  styleUrl: './error-banner.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'alert' },
})
export class ErrorBanner {
  protected readonly glyph = EMOJI.warning;

  /** What went wrong, in the user's language. */
  readonly message = input.required<string>();

  /** The label of the retry button, e.g. "Try again". */
  readonly retryLabel = input.required<string>();

  /** The user asked to try again. */
  readonly retry = output<void>();
}
