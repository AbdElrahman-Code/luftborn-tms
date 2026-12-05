import { ComponentFixture, TestBed } from '@angular/core/testing';

import tasksAr from '../../../../../../public/i18n/tasks/ar.json';
import { provideTasksTestTransloco } from '../../../../../testing/tasks-transloco';
import { TaskLoadError } from './task-load-error';

describe('TaskLoadError', () => {
  let fixture: ComponentFixture<TaskLoadError>;
  let host: HTMLElement;

  async function render(reasonKey: string, lang = 'en'): Promise<void> {
    TestBed.configureTestingModule({ providers: [provideTasksTestTransloco(lang)] });
    fixture = TestBed.createComponent(TaskLoadError);
    fixture.componentRef.setInput('reasonKey', reasonKey);
    host = fixture.nativeElement;
    await fixture.whenStable();
  }

  const message = (): string => host.querySelector('.message')?.textContent?.trim() ?? '';

  it('says that the tasks could not be loaded, and why', async () => {
    await render('tasks.errors.network');

    expect(message()).toBe(
      'We could not load your tasks. The server could not be reached. Check your connection.',
    );
  });

  it('gives whatever reason it is given', async () => {
    await render('tasks.errors.server');

    expect(message()).toBe(
      'We could not load your tasks. The server had a problem. Try again in a moment.',
    );
  });

  it('is an alert with a "Try again" button that asks to retry', async () => {
    await render('tasks.errors.unknown');
    let retries = 0;
    fixture.componentInstance.retry.subscribe(() => (retries += 1));

    host.querySelector('button')?.click();

    expect(host.querySelector('app-error-banner')?.getAttribute('role')).toBe('alert');
    expect(host.querySelector('button')?.textContent?.trim()).toBe('Try again');
    expect(retries).toBe(1);
  });

  it('is worded in Arabic when that is the language', async () => {
    await render('tasks.errors.network', 'ar');

    expect(message()).toBe(tasksAr.load.failed.replace('{{reason}}', tasksAr.errors.network));
    expect(host.querySelector('button')?.textContent?.trim()).toBe(tasksAr.load.retry);
  });
});
