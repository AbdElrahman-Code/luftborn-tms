import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { provideTranslocoScope, TranslocoPipe } from '@jsverse/transloco';

import { Task, TASK_STATUSES, TaskStatus } from '../../domain/task';

/**
 * The kebab menu of a task: Edit, Move to (a submenu of the three states, the current one
 * disabled) and Delete.
 *
 * It is also the keyboard and screen-reader way to change a task's status, since dragging a card
 * has no keyboard equivalent (WCAG 2.5.7). It only reports what was chosen; the owner acts on it.
 */
@Component({
  selector: 'app-task-actions-menu',
  imports: [MatButtonModule, MatIconModule, MatMenuModule, TranslocoPipe],
  providers: [provideTranslocoScope('tasks')],
  templateUrl: './task-actions-menu.html',
  styleUrl: './task-actions-menu.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskActionsMenu {
  readonly task = input.required<Task>();

  /** Edit was chosen. */
  readonly edit = output<void>();

  /** A status was chosen from "Move to". */
  readonly move = output<TaskStatus>();

  /** Delete was chosen. The owner still asks for confirmation. */
  readonly remove = output<void>();

  protected readonly statuses = TASK_STATUSES;
}
