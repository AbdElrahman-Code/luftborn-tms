import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Skeleton } from './skeleton';

describe('Skeleton', () => {
  let fixture: ComponentFixture<Skeleton>;
  let host: HTMLElement;

  beforeEach(() => {
    fixture = TestBed.createComponent(Skeleton);
    host = fixture.nativeElement;
  });

  it('is hidden from assistive technology', async () => {
    await fixture.whenStable();

    expect(host.getAttribute('aria-hidden')).toBe('true');
  });

  it('fills its container with a one-line block by default', async () => {
    await fixture.whenStable();

    expect(host.style.inlineSize).toBe('100%');
    expect(host.style.blockSize).toBe('1rem');
    expect(host.style.borderRadius).toBe('4px');
  });

  it('takes its size and shape from its inputs', async () => {
    fixture.componentRef.setInput('width', '40px');
    fixture.componentRef.setInput('height', '40px');
    fixture.componentRef.setInput('radius', '50%');
    await fixture.whenStable();

    expect(host.style.inlineSize).toBe('40px');
    expect(host.style.blockSize).toBe('40px');
    expect(host.style.borderRadius).toBe('50%');
  });
});
