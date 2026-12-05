import { ComponentFixture, TestBed } from '@angular/core/testing';

import tasksAr from '../../../../../../public/i18n/tasks/ar.json';
import { provideTasksTestTransloco } from '../../../../../testing/tasks-transloco';
import { TaskNoMatches } from './task-no-matches';

describe('TaskNoMatches', () => {
  let fixture: ComponentFixture<TaskNoMatches>;
  let host: HTMLElement;

  async function render(query?: string, lang = 'en'): Promise<void> {
    TestBed.configureTestingModule({ providers: [provideTasksTestTransloco(lang)] });
    fixture = TestBed.createComponent(TaskNoMatches);
    if (query !== undefined) {
      fixture.componentRef.setInput('query', query);
    }
    host = fixture.nativeElement;
    await fixture.whenStable();
  }

  const heading = (): string => host.querySelector('.heading')?.textContent?.trim() ?? '';

  it('names what was searched for, in quotes', async () => {
    await render('zzz');

    expect(heading()).toBe('No tasks match “zzz”');
    expect(host.querySelector('.hint')?.textContent).toBe(
      'Try a different search or clear the filters.',
    );
  });

  it('speaks only of the filters when nothing was searched for', async () => {
    await render();

    expect(heading()).toBe('No tasks match your filters');
  });

  it('is announced politely, since it replaces what was on screen', async () => {
    await render('zzz');

    expect(host.querySelector('app-empty-state')?.getAttribute('role')).toBe('status');
  });

  it('asks for the filters to be cleared from its button', async () => {
    await render('zzz');
    let requests = 0;
    fixture.componentInstance.clear.subscribe(() => (requests += 1));

    host.querySelector('button')?.click();

    expect(requests).toBe(1);
    expect(host.querySelector('button')?.textContent?.trim()).toBe('Clear filters');
  });

  it('is worded in Arabic when that is the language', async () => {
    await render('zzz', 'ar');

    expect(heading()).toBe(tasksAr.empty.noMatchesQuery.replace('{{query}}', 'zzz'));
    expect(host.querySelector('button')?.textContent?.trim()).toBe(tasksAr.empty.clear);
  });
});
