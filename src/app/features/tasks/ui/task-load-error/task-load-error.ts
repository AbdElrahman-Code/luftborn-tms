import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { provideTranslocoScope, TranslocoPipe } from '@jsverse/transloco';

import { ErrorBanner } from '../../../../shared/ui/error-banner/error-banner';

/**
 * "We could not load your tasks", followed by the reason, and a button to try again. The reason
 * comes in as a translation key so it is worded in the language on screen, and so this component
 * needs to know nothing about what can go wrong.
 */
@Component({
  selector: 'app-task-load-error',
  imports: [ErrorBanner, TranslocoPipe],
  providers: [provideTranslocoScope('tasks')],
  template: `
    <app-error-banner
      [message]="'tasks.load.failed' | transloco: { reason: reasonKey() | transloco }"
      [retryLabel]="'tasks.load.retry' | transloco"
      (retry)="retry.emit()"
    />
  `,
  styles: ':host { display: block; }',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskLoadError {
  /** The translation key, scope included, of why loading failed: `tasks.errors.network`. */
  readonly reasonKey = input.required<string>();

  /** The user asked to try again. */
  readonly retry = output<void>();
}
