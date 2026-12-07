import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ChartSkeleton, ChartSkeletonShape } from './chart-skeleton';

describe('ChartSkeleton', () => {
  let fixture: ComponentFixture<ChartSkeleton>;
  let host: HTMLElement;

  async function render(shape: ChartSkeletonShape): Promise<void> {
    fixture = TestBed.createComponent(ChartSkeleton);
    host = fixture.nativeElement;
    fixture.componentRef.setInput('shape', shape);
    await fixture.whenStable();
  }

  const blocks = (): NodeListOf<Element> => host.querySelectorAll('app-skeleton');

  it('stands in for a ring and its three legend lines when it is a doughnut', async () => {
    await render('donut');

    expect(blocks()).toHaveLength(4);
    expect(host.querySelector('.ring')).not.toBeNull();
    expect(host.querySelectorAll('.legend app-skeleton')).toHaveLength(3);
  });

  it('stands in for three bars of different lengths when it is rows', async () => {
    await render('rows');

    expect(blocks()).toHaveLength(3);
    const widths = Array.from(blocks(), (block) => (block as HTMLElement).style.inlineSize);
    expect(new Set(widths).size).toBe(3);
  });

  it('stands in for a week of columns of different heights when it is columns', async () => {
    await render('columns');

    expect(blocks()).toHaveLength(7);
    const heights = Array.from(blocks(), (block) => (block as HTMLElement).style.blockSize);
    expect(new Set(heights).size).toBeGreaterThan(1);
  });

  it('shows only the shape it was given', async () => {
    await render('rows');

    expect(host.querySelector('.ring')).toBeNull();
    expect(host.querySelector('.columns')).toBeNull();
  });

  it('is hidden from assistive technology: it carries no meaning of its own', async () => {
    await render('donut');

    expect(host.getAttribute('aria-hidden')).toBe('true');
  });
});
