import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

/** Placeholder so the lazy route resolves; the user overview replaces it. */
@Component({
  selector: 'app-team',
  imports: [TranslocoPipe],
  template: `<h1>{{ 'nav.team' | transloco }}</h1>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Team {}
