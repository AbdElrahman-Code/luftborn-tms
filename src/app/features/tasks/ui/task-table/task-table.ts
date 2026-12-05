import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatSortModule, Sort } from '@angular/material/sort';
import { MatTableModule } from '@angular/material/table';
import { provideTranslocoScope, TranslocoPipe } from '@jsverse/transloco';

import { Avatar } from '../../../../shared/ui/avatar/avatar';
import { injectActiveLang } from '../../../../shared/utils/active-lang';
import { parseDateOnly } from '../../domain/date-only';
import { Task } from '../../domain/task';
import { TaskSort, toTaskSort } from '../../domain/task-sort';
import { PriorityBadge } from '../priority-badge/priority-badge';
import { TaskActionsMenu } from '../task-actions-menu/task-actions-menu';
import type { TaskMoveRequest } from '../task-column/task-column';

const NO_IDS: ReadonlySet<string> = new Set();

/**
 * The tasks as a table: title, status, priority, assignee, due date, and the menu of actions.
 *
 * It shows the rows it is given, in the order given, and reports what the user asks for: a column
 * to sort by (the table sorts nothing itself), a task to edit, move or delete. The title opens the
 * editor, as it does on a card. An overdue task has a red stripe on its first cell, an icon and a
 * word for screen readers, so lateness is not conveyed by colour alone.
 *
 * A table does not shrink below its columns, so on a narrow screen it scrolls sideways inside its
 * own box rather than widening the page.
 */
@Component({
  selector: 'app-task-table',
  imports: [
    Avatar,
    MatIconModule,
    MatSortModule,
    MatTableModule,
    PriorityBadge,
    TaskActionsMenu,
    TranslocoPipe,
  ],
  providers: [provideTranslocoScope('tasks')],
  templateUrl: './task-table.html',
  styleUrl: './task-table.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskTable {
  private readonly lang = injectActiveLang();

  /** The rows, already sorted and paged by the owner. */
  readonly tasks = input.required<readonly Task[]>();

  /** Ids of the tasks to flag as overdue. */
  readonly overdueIds = input<ReadonlySet<string>>(NO_IDS);

  /** The column the rows are sorted by, so its header shows the arrow. `null`: not sorted. */
  readonly sort = input<TaskSort | null>(null);

  /** A header was pressed. `null` means the sort was cleared. */
  readonly sortChange = output<TaskSort | null>();

  readonly edit = output<Task>();
  readonly move = output<TaskMoveRequest>();
  readonly remove = output<Task>();

  protected readonly columns = [
    'title',
    'status',
    'priority',
    'assignee',
    'dueDate',
    'actions',
  ] as const;

  private readonly dateFormat = computed(
    () => new Intl.DateTimeFormat(this.lang(), { dateStyle: 'medium' }),
  );

  /** Keeps a row's elements (and a focused menu button) when the rows are re-sorted. */
  protected readonly trackById = (_index: number, task: Task): string => task.id;

  /** The due date in the way the active language writes dates; unreadable text is shown as is. */
  protected dueText(task: Task): string {
    const date = parseDateOnly(task.dueDate);
    return date ? this.dateFormat().format(date) : task.dueDate;
  }

  protected onSort(event: Sort): void {
    this.sortChange.emit(toTaskSort(event.active, event.direction));
  }
}
