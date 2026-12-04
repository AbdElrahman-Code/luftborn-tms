import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

/** Placeholder so the lazy route resolves; the statistics and charts replace it. */
@Component({
  selector: 'app-dashboard',
  imports: [TranslocoPipe],
  template: `<h1>{{ 'nav.dashboard' | transloco }}</h1>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Dashboard {}
