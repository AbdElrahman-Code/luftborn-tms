import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ErrorBanner } from './error-banner';

describe('ErrorBanner', () => {
  let fixture: ComponentFixture<ErrorBanner>;
  let host: HTMLElement;

  beforeEach(async () => {
    fixture = TestBed.createComponent(ErrorBanner);
    fixture.componentRef.setInput('message', 'Could not load the tasks.');
    fixture.componentRef.setInput('retryLabel', 'Try again');
    host = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('is an alert, so a screen reader reads it as soon as it appears', () => {
    expect(host.getAttribute('role')).toBe('alert');
  });

  it('shows the message and the retry label', () => {
    expect(host.querySelector('.message')?.textContent).toBe('Could not load the tasks.');
    expect(host.querySelector('button')?.textContent?.trim()).toBe('Try again');
  });

  it('emits retry when the button is pressed', () => {
    let retries = 0;
    fixture.componentInstance.retry.subscribe(() => (retries += 1));

    host.querySelector('button')?.click();
    host.querySelector('button')?.click();

    expect(retries).toBe(2);
  });

  it('keeps its icon out of the accessibility tree', () => {
    expect(host.querySelector('mat-icon')?.getAttribute('aria-hidden')).toBe('true');
  });
});
