import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import type { ChartDatum, ChartTableHeaders } from '../chart/chart-datum';

/** Which way the bars grow: sideways from the start edge, or up from the bottom edge. */
export type BarOrientation = 'horizontal' | 'vertical';

/** A rectangle inside an SVG viewport, in percentages of that viewport. */
interface Box {
  readonly x: string;
  readonly y: string;
  readonly width: string;
  readonly height: string;
}

interface Bar {
  readonly label: string;
  readonly color: string;
  /** The value, written in the language on screen. */
  readonly count: string;
  /** How much of the plot the bar fills, as a CSS percentage: the number sits just past it. */
  readonly share: string;
  /** Where the bar is drawn, or nothing for a value of zero. */
  readonly extent: Box | null;
}

// A bar is a rounded rectangle with a square one laid over the half that stands on the baseline,
// so that only the end that shows the value is rounded. Percentages of the bar's own box.
const BASE_SIDEWAYS: Box = { x: '0%', y: '0%', width: '50%', height: '100%' };
const BASE_UPWARDS: Box = { x: '0%', y: '50%', width: '100%', height: '50%' };

/** `0.3333` as `33.33%`: precise enough for the eye, short enough to read in the markup. */
const percent = (fraction: number): string => `${Math.round(fraction * 10_000) / 100}%`;

/**
 * A bar chart of `{ label, value, color }` values, as rows or as columns. Each bar is as long as
 * its value is large next to the largest one, with its number written just past its end.
 *
 * The bars are SVG rectangles sized in percentages, so there is no charting library and no
 * measuring: they stretch with the width they are given. Every word is HTML, so it takes the
 * language, the reading direction and the text size of the page. Rows grow from the start edge
 * and turn around in right-to-left layouts; columns stand on the bottom edge, and their order
 * follows the reading direction, as a timeline does in Arabic. It knows no language of its own:
 * the texts come in as inputs, and `locale` decides how numbers and the summary list are written.
 *
 * For assistive technology the plot is one image named by a summary of all the values, and a
 * data table that is read out but not shown says the same in full.
 */
@Component({
  selector: 'app-bar-chart',
  templateUrl: './bar-chart.html',
  styleUrl: './bar-chart.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BarChart {
  readonly data = input.required<readonly ChartDatum[]>();

  /** What the chart shows, e.g. "Tasks by priority": the start of its summary and the table's caption. */
  readonly label = input.required<string>();

  /** The words above the table's columns. */
  readonly headers = input.required<Pick<ChartTableHeaders, 'label' | 'value'>>();

  readonly orientation = input<BarOrientation>('horizontal');

  /** The language numbers are written in, e.g. `ar` for Arabic digits. */
  readonly locale = input('en');

  protected readonly vertical = computed(() => this.orientation() === 'vertical');
  protected readonly base = computed(() => (this.vertical() ? BASE_UPWARDS : BASE_SIDEWAYS));

  private readonly numbers = computed(() => new Intl.NumberFormat(this.locale()));

  protected readonly bars = computed<readonly Bar[]>(() => {
    const vertical = this.vertical();
    const values = this.data().map((datum) => Math.max(datum.value, 0));
    const largest = Math.max(0, ...values);

    return this.data().map((datum, index) => {
      const value = values[index];
      const fraction = largest > 0 ? value / largest : 0;
      const share = percent(fraction);
      // Rows fill from the left of their plot; columns fill from the bottom, so hang from the top.
      const extent: Box = vertical
        ? { x: '0%', y: percent(1 - fraction), width: '100%', height: share }
        : { x: '0%', y: '0%', width: share, height: '100%' };

      return {
        label: datum.label,
        color: datum.color,
        count: this.numbers().format(value),
        share,
        extent: value > 0 ? extent : null,
      };
    });
  });

  /** "Tasks by priority: High 4, Medium 2, and Low 1". */
  protected readonly summary = computed(() => {
    const values = this.bars().map((bar) => `${bar.label} ${bar.count}`);
    if (values.length === 0) {
      return this.label();
    }
    const list = new Intl.ListFormat(this.locale(), { style: 'long', type: 'conjunction' });
    return `${this.label()}: ${list.format(values)}`;
  });
}
