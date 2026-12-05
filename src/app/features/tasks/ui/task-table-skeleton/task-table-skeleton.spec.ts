import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TaskTableSkeleton } from './task-table-skeleton';

describe('TaskTableSkeleton', () => {
  let fixture: ComponentFixture<TaskTableSkeleton>;
  let host: HTMLElement;

  beforeEach(async () => {
    fixture = TestBed.createComponent(TaskTableSkeleton);
    host = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('sketches a header and eight rows', () => {
    expect(host.querySelectorAll('.row--head')).toHaveLength(1);
    expect(host.querySelectorAll('.row:not(.row--head)')).toHaveLength(8);
  });

  it('has a block for each of the five sortable columns in every row', () => {
    expect(host.querySelector('.row--head')?.querySelectorAll('app-skeleton')).toHaveLength(5);
    // The assignee column holds an avatar and a name, which makes two blocks in one cell.
    expect(
      host.querySelector('.row:not(.row--head)')?.querySelectorAll('app-skeleton'),
    ).toHaveLength(6);
  });

  it('is hidden from assistive technology, since the owner marks the page busy', () => {
    expect(host.getAttribute('aria-hidden')).toBe('true');
  });

  it('holds no text and nothing to interact with', () => {
    expect(host.textContent?.trim()).toBe('');
    expect(host.querySelector('button, a, input')).toBeNull();
  });
});
