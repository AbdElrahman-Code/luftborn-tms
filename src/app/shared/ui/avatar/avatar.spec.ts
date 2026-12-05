import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Avatar } from './avatar';

describe('Avatar', () => {
  let fixture: ComponentFixture<Avatar>;
  let host: HTMLElement;

  beforeEach(() => {
    fixture = TestBed.createComponent(Avatar);
    fixture.componentRef.setInput('initials', 'JD');
    host = fixture.nativeElement;
  });

  it('shows the initials', async () => {
    await fixture.whenStable();

    expect(host.textContent?.trim()).toBe('JD');
  });

  it('is decorative unless it has a label', async () => {
    await fixture.whenStable();

    expect(host.getAttribute('aria-hidden')).toBe('true');
    expect(host.getAttribute('role')).toBeNull();
    expect(host.getAttribute('aria-label')).toBeNull();
  });

  it('becomes an image named after the person when given a label', async () => {
    fixture.componentRef.setInput('label', 'John Doe');
    await fixture.whenStable();

    expect(host.getAttribute('role')).toBe('img');
    expect(host.getAttribute('aria-label')).toBe('John Doe');
    expect(host.getAttribute('aria-hidden')).toBeNull();
  });

  it('is the small 24px circle unless asked for the medium one', async () => {
    await fixture.whenStable();
    expect(host.classList.contains('avatar--md')).toBe(false);

    fixture.componentRef.setInput('size', 'md');
    await fixture.whenStable();
    expect(host.classList.contains('avatar--md')).toBe(true);
  });
});
