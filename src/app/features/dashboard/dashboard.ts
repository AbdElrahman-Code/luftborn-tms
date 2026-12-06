import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

import { BoardPage } from '@features/tasks';

/**
 * The dashboard (DESIGN 2): the tasks feature's board, with its filter bar, under the page's
 * heading. Figma shows no heading, so it is there for screen readers only.
 *
 * The four stat cards come in a later phase and go in the region marked below.
 */
@Component({
  selector: 'app-dashboard',
  imports: [BoardPage, TranslocoPipe],
  template: `
    <h1 class="tms-visually-hidden">{{ 'nav.dashboard' | transloco }}</h1>
    <!-- STAT CARDS PLACEHOLDER: the stat card row (DESIGN 3.7) goes here in a later phase. -->
    <app-board-page />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Dashboard {}
