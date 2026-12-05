import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoService } from '@jsverse/transloco';

import { provideTasksTestTransloco } from '../../../../../testing/tasks-transloco';
import { TaskPriority } from '../../domain/task';
import { PriorityBadge } from './priority-badge';

describe('PriorityBadge', () => {
  let fixture: ComponentFixture<PriorityBadge>;
  let host: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideTasksTestTransloco()] });
    fixture = TestBed.createComponent(PriorityBadge);
    host = fixture.nativeElement;
  });

  async function show(priority: TaskPriority): Promise<void> {
    fixture.componentRef.setInput('priority', priority);
    await fixture.whenStable();
  }

  it.each([
    ['high', 'High'],
    ['medium', 'Medium'],
    ['low', 'Low'],
  ] as const)('writes %s as "%s" and tags it for styling', async (priority, text) => {
    await show(priority);

    expect(host.textContent?.trim()).toBe(text);
    expect(host.dataset['priority']).toBe(priority);
  });

  it('follows the language', async () => {
    await show('high');

    TestBed.inject(TranslocoService).setActiveLang('ar');
    await fixture.whenStable();

    expect(host.textContent?.trim()).toBe('عالية');
  });

  it('follows the priority when it changes', async () => {
    await show('high');
    await show('low');

    expect(host.textContent?.trim()).toBe('Low');
    expect(host.dataset['priority']).toBe('low');
  });
});
