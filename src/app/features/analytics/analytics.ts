import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

/** Placeholder so the lazy route resolves; the charts replace it. */
@Component({
  selector: 'app-analytics',
  imports: [TranslocoPipe],
  template: `<h1>{{ 'nav.analytics' | transloco }}</h1>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Analytics {}
