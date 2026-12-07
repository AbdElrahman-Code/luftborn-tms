import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ICONS } from '../icon/icons';
import { Panel } from './panel';

@Component({
  imports: [Panel],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-panel heading="Tasks by status" [count]="count()">
      <p class="content">The chart</p>
    </app-panel>
    <app-panel heading="Tasks by priority">
      <p class="content">Another chart</p>
    </app-panel>
    <app-panel heading="Team members" icon="team" count="3">
      <p class="content">The people</p>
    </app-panel>
  `,
})
class HostComponent {
  readonly count = signal<string | undefined>('12');
}

describe('Panel', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HTMLElement;

  const panels = (): HTMLElement[] => Array.from(host.querySelectorAll('app-panel'));
  const text = (element: Element | null | undefined): string =>
    element?.textContent?.replace(/\s+/g, ' ').trim() ?? '';

  beforeEach(async () => {
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('puts its heading in an h2', () => {
    const heading = panels()[0].querySelector('h2');

    expect(text(heading)).toBe('Tasks by status');
  });

  it('is a labelled section: the heading is its name', () => {
    const section = panels()[0].querySelector('section');
    const heading = panels()[0].querySelector('h2');

    expect(heading?.id).toBeTruthy();
    expect(section?.getAttribute('aria-labelledby')).toBe(heading?.id);
  });

  it('gives each panel a heading of its own, so each section has its own name', () => {
    const [first, second] = panels().map((panel) => panel.querySelector('h2')?.id);

    expect(first).not.toBe(second);
  });

  it('shows the count in a badge beside the heading', () => {
    const header = panels()[0].querySelector('.header');

    expect(text(header?.querySelector('.count'))).toBe('12');
    expect(header?.contains(panels()[0].querySelector('h2'))).toBe(true);
  });

  it('shows no badge when it has no count', () => {
    expect(panels()[1].querySelector('.count')).toBeNull();
  });

  it('follows the count when it changes', async () => {
    fixture.componentInstance.count.set('0');
    await fixture.whenStable();

    expect(text(panels()[0].querySelector('.count'))).toBe('0');
  });

  it('removes the badge when the count goes away', async () => {
    fixture.componentInstance.count.set(undefined);
    await fixture.whenStable();

    expect(panels()[0].querySelector('.count')).toBeNull();
  });

  describe('with an icon', () => {
    const header = (): HTMLElement => panels()[2].querySelector<HTMLElement>('.header')!;

    it('draws the icon of the registry before the heading, hidden from assistive technology', () => {
      const icon = header().querySelector('app-icon');
      const heading = header().querySelector('h2')!;

      expect(icon?.textContent).toBe(ICONS.team);
      expect(icon?.getAttribute('aria-hidden')).toBe('true');
      expect(icon?.compareDocumentPosition(heading)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    });

    it('keeps it out of the heading, so the name of the section is the text of the heading', () => {
      const heading = header().querySelector('h2')!;
      const section = panels()[2].querySelector('section');

      expect(heading.querySelector('app-icon')).toBeNull();
      expect(text(heading)).toBe('Team members');
      expect(section?.getAttribute('aria-labelledby')).toBe(heading.id);
    });

    it('keeps the badge last in the header', () => {
      expect(header().lastElementChild?.classList.contains('count')).toBe(true);
      expect(text(header().querySelector('.count'))).toBe('3');
    });

    it('is not drawn by a panel without one', () => {
      expect(panels()[0].querySelector('app-icon')).toBeNull();
      expect(panels()[1].querySelector('app-icon')).toBeNull();
    });
  });

  it('shows what it is given under the heading', () => {
    const body = panels()[0].querySelector('.body');

    expect(text(body?.querySelector('.content'))).toBe('The chart');
  });
});
