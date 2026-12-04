import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

/** Placeholder so the lazy route resolves; the user overview replaces it. */
@Component({
  selector: 'app-users',
  imports: [TranslocoPipe],
  template: `<h1>{{ 'nav.users' | transloco }}</h1>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Users {}
