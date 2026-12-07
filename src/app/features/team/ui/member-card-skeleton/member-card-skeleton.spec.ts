import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MemberCardSkeleton } from './member-card-skeleton';

describe('MemberCardSkeleton', () => {
  let fixture: ComponentFixture<MemberCardSkeleton>;
  let host: HTMLElement;

  beforeEach(async () => {
    fixture = TestBed.createComponent(MemberCardSkeleton);
    host = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('stands in for the name, the four counts, the progress and the foot of a member card', () => {
    expect(host.querySelectorAll('.title app-skeleton')).toHaveLength(1);
    expect(host.querySelectorAll('.counts .count')).toHaveLength(4);
    expect(host.querySelectorAll('.progress app-skeleton')).toHaveLength(2);
    expect(host.querySelectorAll('.assignee app-skeleton')).toHaveLength(2);
  });

  it('draws each count as a glyph and a label, like the rows of the real card', () => {
    for (const count of Array.from(host.querySelectorAll('.counts .count'))) {
      const [glyph, label] = Array.from(count.querySelectorAll<HTMLElement>('app-skeleton'));

      expect(count.querySelectorAll('app-skeleton')).toHaveLength(2);
      expect(glyph.style.borderRadius).toBe('var(--tms-radius-circle)');
      expect(label.style.borderRadius).toBe('var(--tms-radius-sm)');
    }
  });

  it('gives the labels different lengths, as the real ones have', () => {
    const widths = Array.from(
      host.querySelectorAll<HTMLElement>('.counts .count app-skeleton:last-child'),
      (label) => label.style.inlineSize,
    );

    expect(new Set(widths).size).toBeGreaterThan(1);
  });

  it('draws the avatar as a circle', () => {
    const avatar = host.querySelector<HTMLElement>('.assignee app-skeleton');

    expect(avatar?.style.borderRadius).toBe('var(--tms-radius-circle)');
  });

  it('is hidden from assistive technology: it carries no meaning of its own', () => {
    expect(host.getAttribute('aria-hidden')).toBe('true');
  });
});
