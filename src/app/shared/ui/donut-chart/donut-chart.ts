import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import type { ChartDatum, ChartTableHeaders } from '../chart/chart-datum';

const SIZE = 160;
/** Thin marks (docs: at most 24px thick). */
const STROKE = 20;
const RADIUS = (SIZE - STROKE) / 2;

/**
 * The ring's geometry, in the units of its square viewBox. The ring is drawn about as many CSS
 * pixels wide as `size` says, so `gap` is about the 2px of surface between two segments.
 */
export const DONUT_GEOMETRY = {
  size: SIZE,
  stroke: STROKE,
  radius: RADIUS,
  center: SIZE / 2,
  circumference: 2 * Math.PI * RADIUS,
  gap: 2,
} as const;

/** One painted arc of the ring, as the SVG circle that draws it. */
interface Segment {
  readonly color: string;
  readonly title: string;
  readonly dashArray: string;
  readonly dashOffset: number;
}

/**
 * A doughnut chart of `{ label, value, color }` values: each non-zero value is an arc of a ring,
 * as long as its share of the total, with the total in the middle and a legend beside it that
 * gives every value its count and its percentage. Colour is never the only cue: each swatch sits
 * next to the name it stands for.
 *
 * The arcs are SVG circles drawn with `stroke-dasharray`, so there is no charting library. Every
 * word is HTML, so it takes the language, the reading direction and the text size of the page.
 * It knows no language of its own: the texts come in as inputs, and `locale` decides how numbers,
 * percentages and the list in the summary are written.
 *
 * For assistive technology the plot is one image named by a summary of all the values, the legend
 * is left to the eyes, and a data table that is read out but not shown says the same in full.
 */
@Component({
  selector: 'app-donut-chart',
  templateUrl: './donut-chart.html',
  styleUrl: './donut-chart.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DonutChart {
  readonly data = input.required<readonly ChartDatum[]>();

  /** What the chart shows, e.g. "Tasks by status": the start of its summary and the table's caption. */
  readonly label = input.required<string>();

  /** What the number in the middle counts, e.g. "Total". It also names the table's total row. */
  readonly totalLabel = input.required<string>();

  /** The words above the table's columns. */
  readonly headers = input.required<Required<ChartTableHeaders>>();

  /** The language numbers are written in, e.g. `ar` for Arabic digits. */
  readonly locale = input('en');

  protected readonly geometry = DONUT_GEOMETRY;
  protected readonly viewBox = `0 0 ${SIZE} ${SIZE}`;

  private readonly numbers = computed(() => new Intl.NumberFormat(this.locale()));
  private readonly percents = computed(
    () => new Intl.NumberFormat(this.locale(), { style: 'percent', maximumFractionDigits: 0 }),
  );

  protected readonly total = computed(() =>
    this.data().reduce((sum, datum) => sum + Math.max(datum.value, 0), 0),
  );
  protected readonly totalText = computed(() => this.numbers().format(this.total()));
  protected readonly totalShare = computed(() => this.percents().format(this.total() > 0 ? 1 : 0));

  /** Every value, zeros included, written the way the legend and the table show it. */
  protected readonly rows = computed(() => {
    const total = this.total();
    return this.data().map((datum) => {
      const value = Math.max(datum.value, 0);
      return {
        label: datum.label,
        color: datum.color,
        value,
        count: this.numbers().format(value),
        percent: this.percents().format(total > 0 ? value / total : 0),
      };
    });
  });

  /** The arcs of the ring: one per value above zero, in order, starting at twelve o'clock. */
  protected readonly segments = computed<readonly Segment[]>(() => {
    const { circumference, gap } = DONUT_GEOMETRY;
    const total = this.total();
    const visible = this.rows().filter((row) => row.value > 0);
    // A lone arc closes the circle; arcs that meet are parted by the surface showing through.
    const spacing = visible.length > 1 ? gap : 0;

    let start = 0;
    return visible.map((row) => {
      const length = (row.value / total) * circumference;
      const painted = Math.max(length - spacing, 0);
      const segment: Segment = {
        color: row.color,
        title: `${row.label}: ${row.count} (${row.percent})`,
        dashArray: `${painted} ${circumference - painted}`,
        // A negative offset moves the dash forward along the circle; half the gap goes either side.
        dashOffset: -(start + spacing / 2),
      };
      start += length;
      return segment;
    });
  });

  /** "Tasks by status: To Do 3 (25%), In Progress 3 (25%), and Done 6 (50%)". */
  protected readonly summary = computed(() => {
    const values = this.rows().map((row) => `${row.label} ${row.count} (${row.percent})`);
    if (values.length === 0) {
      return this.label();
    }
    const list = new Intl.ListFormat(this.locale(), { style: 'long', type: 'conjunction' });
    return `${this.label()}: ${list.format(values)}`;
  });
}
