import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { provideTranslocoScope, TranslocoPipe } from '@jsverse/transloco';

import { EmptyState } from '@shared/ui/empty-state/empty-state';
import { EMOJI } from '@shared/ui/icon/emoji';

/**
 * What replaces the tasks when the search and the filters leave none: it names the search text
 * when there is one, and offers to clear the filters. It is announced politely, because it
 * replaces what the user was looking at.
 */
@Component({
  selector: 'app-task-no-matches',
  imports: [EmptyState, MatButtonModule, TranslocoPipe],
  providers: [provideTranslocoScope('tasks')],
  template: `
    <app-empty-state
      [glyph]="glyph"
      [live]="true"
      [heading]="
        query()
          ? ('tasks.empty.noMatchesQuery' | transloco: { query: query() })
          : ('tasks.empty.noMatches' | transloco)
      "
      [hint]="'tasks.empty.hint' | transloco"
    >
      <button mat-button type="button" (click)="clear.emit()">
        {{ 'tasks.empty.clear' | transloco }}
      </button>
    </app-empty-state>
  `,
  styles: ':host { display: block; }',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskNoMatches {
  protected readonly glyph = EMOJI.search;

  /** What was searched for, without the spaces around it; empty when only filters narrow the list. */
  readonly query = input('');

  /** The user asked for the filters and the search to be cleared. */
  readonly clear = output<void>();
}
