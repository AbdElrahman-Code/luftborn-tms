import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { provideTranslocoScope, TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';

import { injectActiveLang } from '../../../../shared/utils/active-lang';
import {
  Assignee,
  StatusFilter,
  TASK_PRIORITIES,
  TASK_STATUSES,
  TaskPriority,
} from '../../domain/task';
import type {
  TaskFilterSelection,
  TaskFilterSheet,
  TaskFilterSheetData,
} from '../task-filter-sheet/task-filter-sheet';

/** The select's stand-in for "no filter": an option cannot carry `null` and still show as chosen. */
const ANY = 'any';

/**
 * The strip above the board (docs/DESIGN.md sections 3.8 to 3.10 and 8.7): status chips, the
 * Priority and Assignee dropdowns, "Clear filters" while anything narrows the list, and the
 * "+ New Task" button.
 *
 * It shows the filters it is given and reports each change; the owner applies it. On a phone the
 * dropdowns give way to a "Filters" button that opens them in a bottom sheet, and "+ New Task"
 * becomes a floating action button. Which of the two is shown is CSS, so the markup is the same
 * at every size.
 */
@Component({
  selector: 'app-task-filter-bar',
  imports: [MatButtonModule, MatIconModule, MatSelectModule, TranslocoPipe],
  providers: [provideTranslocoScope('tasks')],
  templateUrl: './task-filter-bar.html',
  styleUrl: './task-filter-bar.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskFilterBar {
  private readonly bottomSheet = inject(MatBottomSheet);
  private readonly transloco = inject(TranslocoService);
  private readonly lang = injectActiveLang();

  readonly status = input.required<StatusFilter>();
  readonly priority = input.required<TaskPriority | null>();
  readonly assigneeId = input.required<string | null>();

  /** Everyone a task can be assigned to. */
  readonly users = input.required<readonly Assignee[]>();

  /** Whether anything narrows the list, the search text included; "Clear filters" shows then. */
  readonly hasActiveFilters = input(false);

  readonly statusChange = output<StatusFilter>();
  readonly priorityChange = output<TaskPriority | null>();
  readonly assigneeChange = output<string | null>();

  /** "Clear filters" was pressed. */
  readonly clear = output<void>();

  /** "+ New Task" was pressed. */
  readonly newTask = output<void>();

  protected readonly any = ANY;
  protected readonly statusOptions: readonly StatusFilter[] = ['all', ...TASK_STATUSES];
  protected readonly priorities = TASK_PRIORITIES;

  /** The name of the chosen assignee, for the dropdown's label. */
  protected readonly assigneeName = computed(
    () => this.users().find((user) => user.id === this.assigneeId())?.name,
  );

  /**
   * What the Assignee dropdown shows as chosen. A person who is not in the list (it has not loaded
   * yet, say) would leave the dropdown blank, so it shows "no filter" until the list has them.
   */
  protected readonly assigneeChoice = computed(() =>
    this.assigneeName() === undefined ? ANY : this.assigneeId(),
  );

  /** How many of the filters kept in the sheet are set, as the digits of the active language. */
  protected readonly sheetFilterCount = computed(() => {
    const count = (this.priority() ? 1 : 0) + (this.assigneeId() ? 1 : 0);
    return count === 0 ? undefined : count;
  });
  protected readonly sheetFilterCountText = computed(() => {
    const count = this.sheetFilterCount();
    return count === undefined ? '' : new Intl.NumberFormat(this.lang()).format(count);
  });

  protected selectStatus(status: StatusFilter): void {
    if (status !== this.status()) {
      this.statusChange.emit(status);
    }
  }

  protected selectPriority(value: string): void {
    this.priorityChange.emit(value === ANY ? null : (value as TaskPriority));
  }

  protected selectAssignee(value: string): void {
    this.assigneeChange.emit(value === ANY ? null : value);
  }

  /** Opens the Priority and Assignee filters in a bottom sheet and reports what "Apply" chose. */
  protected async openSheet(): Promise<void> {
    // The sheet is only ever opened on a phone, so it stays out of the main bundle.
    const { TaskFilterSheet: sheetComponent } =
      await import('../task-filter-sheet/task-filter-sheet');
    const data: TaskFilterSheetData = {
      priority: this.priority(),
      assigneeId: this.assigneeId(),
      users: this.users(),
    };
    const sheet = this.bottomSheet.open<TaskFilterSheet, TaskFilterSheetData, TaskFilterSelection>(
      sheetComponent,
      { data, ariaLabel: this.transloco.translate('tasks.filters.sheetTitle') },
    );

    const selection = await firstValueFrom(sheet.afterDismissed());
    if (!selection) {
      return;
    }
    if (selection.priority !== this.priority()) {
      this.priorityChange.emit(selection.priority);
    }
    if (selection.assigneeId !== this.assigneeId()) {
      this.assigneeChange.emit(selection.assigneeId);
    }
  }
}
