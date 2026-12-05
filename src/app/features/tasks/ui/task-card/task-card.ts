import { CdkDragHandle } from '@angular/cdk/drag-drop';
import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { provideTranslocoScope, TranslocoPipe } from '@jsverse/transloco';

import { Avatar } from '../../../../shared/ui/avatar/avatar';
import { injectActiveLang } from '../../../../shared/utils/active-lang';
import { NOW } from '../../../../shared/utils/clock';
import { DueLabel, DueLabelKind, dueLabel } from '../../domain/due-label';
import { Task, TaskStatus } from '../../domain/task';
import { PriorityBadge } from '../priority-badge/priority-badge';
import { TaskActionsMenu } from '../task-actions-menu/task-actions-menu';

const DUE_ICONS: Record<DueLabelKind, string> = {
  overdue: 'warning',
  due: 'event',
  completed: 'check_circle',
};

/**
 * One task as a card (docs/DESIGN.md sections 3.12 to 3.17 and 4): priority, title, description,
 * when it is due or was completed, tags and the assignee.
 *
 * An overdue card has the pink fill and the 4px red stripe on its inline-start edge. On hover only
 * the border and a tinted shadow change, in the colour of the card's status. The title opens the
 * editor and the kebab menu holds Edit, Move to and Delete.
 *
 * Inside a CDK drop list item, the drag handle in the corner starts the drag. Everything here is
 * presentational: it shows what it is given and reports what the user chose.
 */
@Component({
  selector: 'app-task-card',
  imports: [Avatar, CdkDragHandle, MatIconModule, PriorityBadge, TaskActionsMenu, TranslocoPipe],
  providers: [provideTranslocoScope('tasks')],
  templateUrl: './task-card.html',
  styleUrl: './task-card.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskCard {
  private readonly now = inject(NOW);
  private readonly lang = injectActiveLang();

  readonly task = input.required<Task>();

  /** Whether the task is overdue; the owner knows, because the rule is not the card's business. */
  readonly overdue = input(false);

  /** Shows the drag handle. Turn it off where the card cannot be dragged. */
  readonly draggable = input(true);

  /** The title was activated: open the editor. */
  readonly edit = output<void>();

  /** A status was picked from the menu's "Move to". */
  readonly move = output<TaskStatus>();

  /** Delete was picked from the menu. */
  readonly remove = output<void>();

  /** The "due in 3 days" line, with the count written in the digits of the active language. */
  protected readonly due = computed<(DueLabel & { icon: string }) | undefined>(() => {
    const lang = this.lang();
    const label = dueLabel(this.task(), this.now(), { lang, overdue: this.overdue() });
    if (!label) {
      return undefined;
    }
    const numbers = new Intl.NumberFormat(lang);
    const params = Object.fromEntries(
      Object.entries(label.params).map(([name, value]) => [
        name,
        typeof value === 'number' ? numbers.format(value) : value,
      ]),
    );
    return { ...label, params, icon: DUE_ICONS[label.kind] };
  });

  /** "Backend, Security", joined the way the active language joins a list. */
  protected readonly tags = computed(() =>
    new Intl.ListFormat(this.lang(), { type: 'unit', style: 'short' }).format(this.task().tags),
  );

  /** The design shows "@Sarah", not the full name. */
  protected readonly firstName = computed(() => this.task().assignee.name.split(/\s+/)[0]);
}
