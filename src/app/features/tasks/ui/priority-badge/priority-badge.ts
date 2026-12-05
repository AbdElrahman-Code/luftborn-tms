import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { provideTranslocoScope, TranslocoPipe } from '@jsverse/transloco';

import { TaskPriority } from '../../domain/task';

/**
 * The priority of a task as a small coloured label. The colours are the contrast-safe ones of
 * docs/DESIGN.md section 8.1; the text is always there, so colour is never the only signal.
 */
@Component({
  selector: 'app-priority-badge',
  imports: [TranslocoPipe],
  providers: [provideTranslocoScope('tasks')],
  template: `{{ 'tasks.priority.' + priority() | transloco }}`,
  styleUrl: './priority-badge.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[attr.data-priority]': 'priority()' },
})
export class PriorityBadge {
  readonly priority = input.required<TaskPriority>();
}
