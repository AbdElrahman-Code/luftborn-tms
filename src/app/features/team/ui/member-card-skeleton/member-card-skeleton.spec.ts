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

  it('stands in for the name, the three counts, the progress and the foot of a member card', () => {
    expect(host.querySelectorAll('.title app-skeleton')).toHaveLength(1);
    expect(host.querySelectorAll('.pills app-skeleton')).toHaveLength(3);
    expect(host.querySelectorAll('.progress app-skeleton')).toHaveLength(2);
    expect(host.querySelectorAll('.assignee app-skeleton')).toHaveLength(2);
  });

  it('draws the avatar as a circle', () => {
    const avatar = host.querySelector<HTMLElement>('.assignee app-skeleton');

    expect(avatar?.style.borderRadius).toBe('var(--tms-radius-circle)');
  });

  it('is hidden from assistive technology: it carries no meaning of its own', () => {
    expect(host.getAttribute('aria-hidden')).toBe('true');
  });
});
