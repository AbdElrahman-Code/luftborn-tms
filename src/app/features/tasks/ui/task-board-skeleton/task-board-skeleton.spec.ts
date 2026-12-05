import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TaskBoardSkeleton } from './task-board-skeleton';

describe('TaskBoardSkeleton', () => {
  let fixture: ComponentFixture<TaskBoardSkeleton>;
  let host: HTMLElement;

  beforeEach(async () => {
    fixture = TestBed.createComponent(TaskBoardSkeleton);
    host = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('sketches three columns of three cards', () => {
    expect(host.querySelectorAll('.column')).toHaveLength(3);
    expect(host.querySelectorAll('.card')).toHaveLength(9);
  });

  it('gives each column a header', () => {
    const headers = host.querySelectorAll('.column > .header');

    expect(headers).toHaveLength(3);
  });

  it('is hidden from assistive technology, since the owner marks the page busy', () => {
    expect(host.getAttribute('aria-hidden')).toBe('true');
  });

  it('holds no text and nothing to interact with', () => {
    expect(host.textContent?.trim()).toBe('');
    expect(host.querySelector('button, a, input')).toBeNull();
  });
});
