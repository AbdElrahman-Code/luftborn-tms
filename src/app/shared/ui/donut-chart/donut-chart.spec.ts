import { ComponentFixture, TestBed } from '@angular/core/testing';

import type { ChartDatum } from '../chart/chart-datum';
import { DONUT_GEOMETRY, DonutChart } from './donut-chart';

const DATA: readonly ChartDatum[] = [
  { label: 'To Do', value: 3, color: 'var(--tms-color-primary)' },
  { label: 'In Progress', value: 3, color: 'var(--tms-color-orange-strong)' },
  { label: 'Done', value: 6, color: 'var(--tms-color-success)' },
];

const HEADERS = { label: 'Status', value: 'Tasks', share: 'Share' };

describe('DonutChart', () => {
  let fixture: ComponentFixture<DonutChart>;
  let host: HTMLElement;

  async function render(inputs: Record<string, unknown> = {}): Promise<void> {
    const values = {
      data: DATA,
      label: 'Tasks by status',
      totalLabel: 'Total',
      headers: HEADERS,
      ...inputs,
    };
    for (const [name, value] of Object.entries(values)) {
      fixture.componentRef.setInput(name, value);
    }
    await fixture.whenStable();
  }

  const text = (element: Element | null | undefined): string =>
    element?.textContent?.replace(/\s+/g, ' ').trim() ?? '';

  const segments = (): SVGCircleElement[] =>
    Array.from(host.querySelectorAll<SVGCircleElement>('circle.segment'));

  /** The first number of `stroke-dasharray`: how much of the ring the segment paints. */
  const painted = (segment: Element): number =>
    Number(segment.getAttribute('stroke-dasharray')?.split(' ')[0]);

  /** Each legend row as "name count share"; the cells are separate elements, so join them here. */
  const legendRows = (): string[] =>
    Array.from(host.querySelectorAll('.legend .item'), (row) =>
      Array.from(row.querySelectorAll('.name, .count, .share'), text).join(' '),
    );

  beforeEach(() => {
    fixture = TestBed.createComponent(DonutChart);
    host = fixture.nativeElement;
  });

  describe('the ring', () => {
    it('is drawn as one circle segment per value, in the colour it was given', async () => {
      await render();

      expect(segments().map((segment) => segment.getAttribute('stroke'))).toEqual(
        DATA.map((datum) => datum.color),
      );
    });

    it('sizes each segment by its share of the total, with a surface gap between neighbours', async () => {
      await render();

      const { circumference, gap } = DONUT_GEOMETRY;
      const [todo, inProgress, done] = segments().map(painted);

      // 3 : 3 : 6 of 12 is a quarter, a quarter and a half of the ring, each short by the gap.
      expect(todo).toBeCloseTo(circumference / 4 - gap, 5);
      expect(inProgress).toBeCloseTo(circumference / 4 - gap, 5);
      expect(done).toBeCloseTo(circumference / 2 - gap, 5);
    });

    it('starts each segment where the one before it ended', async () => {
      await render();

      const { circumference, gap } = DONUT_GEOMETRY;
      const offsets = segments().map((segment) =>
        Number(segment.getAttribute('stroke-dashoffset')),
      );

      // A negative offset moves the dash forward along the circle; the gap is split either side.
      expect(offsets[0]).toBeCloseTo(-gap / 2, 5);
      expect(offsets[1]).toBeCloseTo(-(circumference / 4 + gap / 2), 5);
      expect(offsets[2]).toBeCloseTo(-(circumference / 2 + gap / 2), 5);
    });

    it('closes the circle with no gap at all when one value has everything', async () => {
      await render({
        data: [
          { label: 'To Do', value: 0, color: 'red' },
          { label: 'Done', value: 5, color: 'green' },
        ],
      });

      expect(segments()).toHaveLength(1);
      expect(painted(segments()[0])).toBeCloseTo(DONUT_GEOMETRY.circumference, 5);
      expect(Number(segments()[0].getAttribute('stroke-dashoffset'))).toBeCloseTo(0, 5);
    });

    it('draws no segment for a value of zero', async () => {
      await render({
        data: [
          { label: 'To Do', value: 0, color: 'red' },
          { label: 'Done', value: 2, color: 'green' },
          { label: 'In Progress', value: 2, color: 'blue' },
        ],
      });

      expect(segments().map((segment) => segment.getAttribute('stroke'))).toEqual([
        'green',
        'blue',
      ]);
    });

    it('shows only the empty track when there is nothing to show', async () => {
      await render({ data: DATA.map((datum) => ({ ...datum, value: 0 })) });

      expect(segments()).toHaveLength(0);
      expect(host.querySelector('circle.track')).not.toBeNull();
    });

    it('keeps the track out from between the segments, which stay surface-coloured', async () => {
      await render();

      expect(host.querySelector('circle.track')).toBeNull();
    });

    it('is hidden from assistive technology, which gets the label and the table instead', async () => {
      await render();

      expect(host.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    });

    it('follows the data when it changes', async () => {
      await render();

      await render({ data: [{ label: 'To Do', value: 1, color: 'red' }] });

      expect(segments()).toHaveLength(1);
    });
  });

  describe('the centre', () => {
    it('shows the total and what it is the total of', async () => {
      await render();

      expect(text(host.querySelector('.total'))).toBe('12');
      expect(text(host.querySelector('.caption'))).toBe('Total');
    });

    it('writes the total in the digits of the language', async () => {
      await render({ locale: 'ar' });

      expect(text(host.querySelector('.total'))).toBe(new Intl.NumberFormat('ar').format(12));
    });
  });

  describe('the legend', () => {
    it('names every value with its count and its share, zeros included', async () => {
      await render({
        data: [
          { label: 'To Do', value: 1, color: 'red' },
          { label: 'In Progress', value: 0, color: 'orange' },
          { label: 'Done', value: 3, color: 'green' },
        ],
      });

      expect(legendRows()).toEqual(['To Do 1 25%', 'In Progress 0 0%', 'Done 3 75%']);
    });

    it('rounds each share to a whole percent', async () => {
      await render({
        data: [
          { label: 'A', value: 1, color: 'red' },
          { label: 'B', value: 2, color: 'blue' },
        ],
      });

      expect(legendRows()).toEqual(['A 1 33%', 'B 2 67%']);
    });

    it('has a share of zero, not NaN, when the total is zero', async () => {
      await render({ data: [{ label: 'To Do', value: 0, color: 'red' }] });

      expect(legendRows()).toEqual(['To Do 0 0%']);
    });

    it('writes counts and shares the way the language writes them', async () => {
      await render({ locale: 'ar' });

      const numbers = new Intl.NumberFormat('ar');
      const percent = new Intl.NumberFormat('ar', { style: 'percent' });
      expect(legendRows()[2]).toBe(`Done ${numbers.format(6)} ${percent.format(0.5)}`);
    });

    it('gives each row a swatch of its colour, beside the text that names it', async () => {
      await render();

      const swatches = Array.from(host.querySelectorAll<HTMLElement>('.legend .swatch'));
      expect(swatches.map((swatch) => swatch.style.getPropertyValue('--swatch'))).toEqual(
        DATA.map((datum) => datum.color),
      );
    });
  });

  describe('for assistive technology', () => {
    it('is an image whose name summarises every value', async () => {
      await render();

      const plot = host.querySelector('[role="img"]');
      expect(plot).not.toBeNull();
      expect(plot?.getAttribute('aria-label')).toBe(
        'Tasks by status: To Do 3 (25%), In Progress 3 (25%), and Done 6 (50%)',
      );
    });

    it('joins the summary the way the language joins a list', async () => {
      await render({ locale: 'ar' });

      const label = host.querySelector('[role="img"]')?.getAttribute('aria-label') ?? '';
      expect(label.startsWith('Tasks by status: ')).toBe(true);
      expect(label).toContain(new Intl.NumberFormat('ar').format(6));
    });

    it('is named by the label alone when there is nothing to list', async () => {
      await render({ data: [] });

      expect(host.querySelector('[role="img"]')?.getAttribute('aria-label')).toBe(
        'Tasks by status',
      );
    });

    it('has a data table that is read out but not shown', async () => {
      await render();

      const table = host.querySelector('table.table');
      expect(table).not.toBeNull();
      expect(text(table?.querySelector('caption'))).toBe('Tasks by status');
      expect(Array.from(table?.querySelectorAll('thead th') ?? [], text)).toEqual([
        'Status',
        'Tasks',
        'Share',
      ]);
    });

    it('lists a row per value in the table, then the total', async () => {
      await render();

      const rows = Array.from(host.querySelectorAll('table.table tr'), (row) =>
        Array.from(row.querySelectorAll('th, td'), text),
      );
      expect(rows).toEqual([
        ['Status', 'Tasks', 'Share'],
        ['To Do', '3', '25%'],
        ['In Progress', '3', '25%'],
        ['Done', '6', '50%'],
        ['Total', '12', '100%'],
      ]);
    });

    it('marks the first cell of every body row as its header', async () => {
      await render();

      const rowHeaders = host.querySelectorAll('table.table tbody th[scope="row"]');
      expect(rowHeaders).toHaveLength(DATA.length);
    });

    it('leaves the legend to the eyes, since the table says the same', async () => {
      await render();

      expect(host.querySelector('.legend')?.getAttribute('aria-hidden')).toBe('true');
    });
  });
});
