import { ComponentFixture, TestBed } from '@angular/core/testing';

import type { ChartDatum } from '../chart/chart-datum';
import { BarChart } from './bar-chart';

const DATA: readonly ChartDatum[] = [
  { label: 'High', value: 4, color: 'var(--tms-color-danger)' },
  { label: 'Medium', value: 2, color: 'var(--tms-color-warning)' },
  { label: 'Low', value: 1, color: 'var(--tms-color-success)' },
];

const HEADERS = { label: 'Priority', value: 'Tasks' };

describe('BarChart', () => {
  let fixture: ComponentFixture<BarChart>;
  let host: HTMLElement;

  async function render(inputs: Record<string, unknown> = {}): Promise<void> {
    const values = {
      data: DATA,
      label: 'Tasks by priority',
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

  const bars = (): Element[] => Array.from(host.querySelectorAll('.bar'));

  /** The box of each bar inside its plot: absent for a bar with nothing to show. */
  const extents = (): SVGElement[] => Array.from(host.querySelectorAll<SVGElement>('svg.extent'));

  const attribute =
    (name: string) =>
    (element: Element | null | undefined): string | null | undefined =>
      element?.getAttribute(name);

  /** Each row as "name value"; the cells are separate elements, so join them here. */
  const rows = (): string[] =>
    bars().map((bar) => Array.from(bar.querySelectorAll('.name, .value'), text).join(' '));

  beforeEach(() => {
    fixture = TestBed.createComponent(BarChart);
    host = fixture.nativeElement;
  });

  describe('the bars', () => {
    it('is drawn as one bar per value, in the colour it was given', async () => {
      await render();

      const fills = bars().map((bar) =>
        Array.from(bar.querySelectorAll('rect'), attribute('fill')),
      );
      // Each bar is a rounded rectangle and a square one that covers its rounded baseline end.
      expect(fills).toEqual(DATA.map((datum) => [datum.color, datum.color]));
    });

    it('sizes each bar by its share of the largest value', async () => {
      await render();

      expect(extents().map(attribute('width'))).toEqual(['100%', '50%', '25%']);
      expect(extents().map(attribute('height'))).toEqual(['100%', '100%', '100%']);
    });

    it('starts each bar at the baseline, where its covering square sits', async () => {
      await render();

      expect(extents().map(attribute('x'))).toEqual(['0%', '0%', '0%']);
      const base = host.querySelector('rect.base');
      // The left half of a bar is square, so only the end that shows the value is rounded.
      expect(base?.getAttribute('x')).toBe('0%');
      expect(base?.getAttribute('width')).toBe('50%');
      expect(base?.getAttribute('height')).toBe('100%');
    });

    it('keeps the name and the number of a value of zero, but draws no bar for it', async () => {
      await render({
        data: [
          { label: 'High', value: 3, color: 'red' },
          { label: 'Low', value: 0, color: 'green' },
        ],
      });

      expect(bars()).toHaveLength(2);
      expect(extents()).toHaveLength(1);
      expect(rows()).toEqual(['High 3', 'Low 0']);
    });

    it('draws no bar at all, and no NaN, when every value is zero', async () => {
      await render({ data: DATA.map((datum) => ({ ...datum, value: 0 })) });

      expect(extents()).toHaveLength(0);
      expect(host.innerHTML).not.toContain('NaN');
      expect(rows()).toEqual(['High 0', 'Medium 0', 'Low 0']);
    });

    it('counts a negative value as zero', async () => {
      await render({
        data: [
          { label: 'High', value: 2, color: 'red' },
          { label: 'Low', value: -5, color: 'green' },
        ],
      });

      expect(extents()).toHaveLength(1);
      expect(rows()).toEqual(['High 2', 'Low 0']);
    });

    it('follows the data when it changes', async () => {
      await render();

      await render({ data: [{ label: 'High', value: 9, color: 'red' }] });

      expect(bars()).toHaveLength(1);
      expect(extents().map(attribute('width'))).toEqual(['100%']);
    });

    it('is hidden from assistive technology, which gets the label and the table instead', async () => {
      await render();

      expect(host.querySelector('svg.mark')?.getAttribute('aria-hidden')).toBe('true');
    });
  });

  describe('the numbers', () => {
    it('shows each name with its number, in the order given', async () => {
      await render();

      expect(rows()).toEqual(['High 4', 'Medium 2', 'Low 1']);
    });

    it('leaves room past the end of each bar, as far as its share, for its number', async () => {
      await render();

      const shares = Array.from(host.querySelectorAll<HTMLElement>('.track'), (track) =>
        track.style.getPropertyValue('--share'),
      );
      expect(shares).toEqual(['100%', '50%', '25%']);
    });

    it('writes numbers the way the language writes them', async () => {
      await render({
        data: [{ label: 'High', value: 1234, color: 'red' }],
        locale: 'ar',
      });

      expect(rows()).toEqual([`High ${new Intl.NumberFormat('ar').format(1234)}`]);
    });

    it('groups thousands', async () => {
      await render({ data: [{ label: 'High', value: 1234, color: 'red' }] });

      expect(rows()).toEqual(['High 1,234']);
    });
  });

  describe('the orientation', () => {
    it('lays the bars out as rows, growing from the start edge, by default', async () => {
      await render();

      expect(host.querySelector('.plot')?.classList.contains('vertical')).toBe(false);
    });

    it('turns around in right-to-left layouts when the bars grow sideways', async () => {
      await render();

      const marks = Array.from(host.querySelectorAll('svg.mark'));
      expect(marks).toHaveLength(DATA.length);
      expect(marks.every((mark) => mark.classList.contains('tms-mirror-rtl'))).toBe(true);
    });

    it('grows columns up from the bottom edge when vertical', async () => {
      await render({ orientation: 'vertical' });

      expect(host.querySelector('.plot')?.classList.contains('vertical')).toBe(true);
      expect(extents().map(attribute('width'))).toEqual(['100%', '100%', '100%']);
      expect(extents().map(attribute('height'))).toEqual(['100%', '50%', '25%']);
      // A column hangs from the top of its plot by whatever it does not fill.
      expect(extents().map(attribute('y'))).toEqual(['0%', '50%', '75%']);
    });

    it('rounds only the top of a column, whose covering square is its lower half', async () => {
      await render({ orientation: 'vertical' });

      const base = host.querySelector('rect.base');
      expect(base?.getAttribute('y')).toBe('50%');
      expect(base?.getAttribute('height')).toBe('50%');
      expect(base?.getAttribute('width')).toBe('100%');
    });

    it('does not turn columns around, since they stand on a horizontal baseline', async () => {
      await render({ orientation: 'vertical' });

      expect(host.querySelector('svg.mark.tms-mirror-rtl')).toBeNull();
    });
  });

  describe('for assistive technology', () => {
    it('is an image whose name summarises every value', async () => {
      await render();

      const plot = host.querySelector('[role="img"]');
      expect(plot).not.toBeNull();
      expect(plot?.getAttribute('aria-label')).toBe(
        'Tasks by priority: High 4, Medium 2, and Low 1',
      );
    });

    it('joins the summary the way the language joins a list, in its digits', async () => {
      await render({ locale: 'ar' });

      const label = host.querySelector('[role="img"]')?.getAttribute('aria-label') ?? '';
      expect(label.startsWith('Tasks by priority: ')).toBe(true);
      expect(label).toContain(new Intl.NumberFormat('ar').format(4));
    });

    it('is named by the label alone when there is nothing to list', async () => {
      await render({ data: [] });

      expect(host.querySelector('[role="img"]')?.getAttribute('aria-label')).toBe(
        'Tasks by priority',
      );
    });

    it('has a data table that is read out but not shown', async () => {
      await render();

      const table = host.querySelector('table.table');
      expect(table).not.toBeNull();
      expect(text(table?.querySelector('caption'))).toBe('Tasks by priority');
      expect(Array.from(table?.querySelectorAll('thead th') ?? [], text)).toEqual([
        'Priority',
        'Tasks',
      ]);
    });

    it('lists a row per value in the table', async () => {
      await render();

      const body = Array.from(host.querySelectorAll('table.table tbody tr'), (row) =>
        Array.from(row.querySelectorAll('th, td'), text),
      );
      expect(body).toEqual([
        ['High', '4'],
        ['Medium', '2'],
        ['Low', '1'],
      ]);
    });

    it('marks the first cell of every body row as its header', async () => {
      await render();

      expect(host.querySelectorAll('table.table tbody th[scope="row"]')).toHaveLength(DATA.length);
    });
  });
});
