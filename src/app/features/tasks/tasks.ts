import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

/** Placeholder so the lazy route resolves; the board, list and task dialogs replace it. */
@Component({
  selector: 'app-tasks',
  imports: [TranslocoPipe],
  template: `<h1>{{ 'nav.tasks' | transloco }}</h1>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Tasks {}
