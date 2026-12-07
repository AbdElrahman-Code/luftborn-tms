import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ICONS } from '@shared/ui/icon/icons';
import { StatCard } from './stat-card';

describe('StatCard', () => {
  let fixture: ComponentFixture<StatCard>;
  let host: HTMLElement;

  async function render(inputs: Record<string, unknown>): Promise<void> {
    const values = { kind: 'total', icon: 'dashboard', label: 'Total Tasks', ...inputs };
    for (const [name, value] of Object.entries(values)) {
      fixture.componentRef.setInput(name, value);
    }
    await fixture.whenStable();
  }

  const text = (selector: string): string | undefined =>
    host.querySelector(selector)?.textContent?.replace(/\s+/g, ' ').trim();

  beforeEach(() => {
    fixture = TestBed.createComponent(StatCard);
    host = fixture.nativeElement;
  });

  it('shows the icon, the label, the number and the change line', async () => {
    await render({ value: '156', change: '+12 this week', tone: 'positive' });

    expect(text('.glyph')).toBe(ICONS.dashboard);
    expect(host.querySelector('.glyph')?.getAttribute('aria-hidden')).toBe('true');
    expect(text('.label > span')).toBe('Total Tasks');
    expect(text('.value')).toBe('156');
    expect(text('.change')).toBe('+12 this week');
    expect(host.querySelector('.change')?.getAttribute('data-tone')).toBe('positive');
  });

  it('names its kind on the host, which picks Figma’s sizes for that card', async () => {
    await render({ kind: 'overdue', icon: 'warning' });

    expect(host.getAttribute('data-kind')).toBe('overdue');
  });

  it('shows a dash when the number is unknown', async () => {
    await render({});

    expect(text('.value')).toBe('—');
  });

  it('shows a skeleton and is busy while the number loads', async () => {
    await render({ value: '1', loading: true });

    expect(host.querySelector('.value app-skeleton')).not.toBeNull();
    expect(text('.value')).toBe('');
    expect(host.getAttribute('aria-busy')).toBe('true');
  });

  it('is not busy once loaded', async () => {
    await render({ value: '1' });

    expect(host.getAttribute('aria-busy')).toBeNull();
  });
});
