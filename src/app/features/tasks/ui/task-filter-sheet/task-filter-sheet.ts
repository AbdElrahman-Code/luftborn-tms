import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { provideTranslocoScope, TranslocoPipe } from '@jsverse/transloco';

import { Assignee, TASK_PRIORITIES, TaskPriority } from '../../domain/task';

/** What the sheet starts from: the filters now in force, and the people to pick from. */
export interface TaskFilterSheetData {
  readonly priority: TaskPriority | null;
  readonly assigneeId: string | null;
  readonly users: readonly Assignee[];
}

/** What "Apply" hands back. Dismissing the sheet any other way hands back nothing. */
export interface TaskFilterSelection {
  readonly priority: TaskPriority | null;
  readonly assigneeId: string | null;
}

/** The select's stand-in for "no filter": an option cannot carry `null` and still show as chosen. */
const ANY = 'any';

/**
 * The Priority and Assignee filters in a bottom sheet, for phones, where the filter bar keeps
 * only the status chips (docs/DESIGN.md section 8.7).
 *
 * The choices are a working copy: "Apply" returns them, "Reset" clears them without closing, and
 * closing the sheet any other way leaves the filters as they were.
 */
@Component({
  selector: 'app-task-filter-sheet',
  imports: [MatButtonModule, MatFormFieldModule, MatSelectModule, TranslocoPipe],
  providers: [provideTranslocoScope('tasks')],
  templateUrl: './task-filter-sheet.html',
  styleUrl: './task-filter-sheet.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskFilterSheet {
  private readonly sheet =
    inject<MatBottomSheetRef<TaskFilterSheet, TaskFilterSelection>>(MatBottomSheetRef);
  protected readonly data = inject<TaskFilterSheetData>(MAT_BOTTOM_SHEET_DATA);

  protected readonly any = ANY;
  protected readonly priorities = TASK_PRIORITIES;

  protected readonly priority = signal<string>(this.data.priority ?? ANY);
  protected readonly assigneeId = signal<string>(this.data.assigneeId ?? ANY);

  protected reset(): void {
    this.priority.set(ANY);
    this.assigneeId.set(ANY);
  }

  protected apply(): void {
    const priority = this.priority();
    const assigneeId = this.assigneeId();
    this.sheet.dismiss({
      priority: priority === ANY ? null : (priority as TaskPriority),
      assigneeId: assigneeId === ANY ? null : assigneeId,
    });
  }
}
