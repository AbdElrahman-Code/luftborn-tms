import { TestBed } from '@angular/core/testing';
import { TranslocoService } from '@jsverse/transloco';

import tasksAr from '../../../../../../public/i18n/tasks/ar.json';
import { provideTasksTestTransloco } from '../../../../../testing/tasks-transloco';
import { TaskPaginatorIntl } from './task-paginator-intl';

describe('TaskPaginatorIntl', () => {
  let intl: TaskPaginatorIntl;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideTasksTestTransloco(), TaskPaginatorIntl],
    });
    intl = TestBed.inject(TaskPaginatorIntl);
    await vi.waitFor(() => expect(intl.itemsPerPageLabel).toBe('Tasks per page'));
  });

  it('words the labels of the paginator in the active language', () => {
    expect(intl.nextPageLabel).toBe('Next page');
    expect(intl.previousPageLabel).toBe('Previous page');
    expect(intl.firstPageLabel).toBe('First page');
    expect(intl.lastPageLabel).toBe('Last page');
  });

  it('says which tasks are on the page', () => {
    expect(intl.getRangeLabel(0, 10, 25)).toBe('1–10 of 25');
    expect(intl.getRangeLabel(1, 10, 25)).toBe('11–20 of 25');
  });

  it('ends the range at the last task on a short last page', () => {
    expect(intl.getRangeLabel(2, 10, 25)).toBe('21–25 of 25');
  });

  it('says "0 of" when there is nothing to page through', () => {
    expect(intl.getRangeLabel(0, 10, 0)).toBe('0 of 0');
    expect(intl.getRangeLabel(0, 0, 25)).toBe('0 of 25');
  });

  it('writes thousands the way the language does', () => {
    expect(intl.getRangeLabel(0, 1000, 12345)).toBe(
      `1–${new Intl.NumberFormat('en').format(1000)} of ${new Intl.NumberFormat('en').format(12345)}`,
    );
  });

  describe('when the language changes', () => {
    it('words everything again and tells the paginator on screen to read it', async () => {
      let changes = 0;
      intl.changes.subscribe(() => (changes += 1));

      TestBed.inject(TranslocoService).setActiveLang('ar');

      await vi.waitFor(() =>
        expect(intl.itemsPerPageLabel).toBe(tasksAr.list.paginator.itemsPerPage),
      );
      expect(changes).toBeGreaterThan(0);
      expect(intl.nextPageLabel).toBe(tasksAr.list.paginator.nextPage);
      const digits = new Intl.NumberFormat('ar');
      expect(intl.getRangeLabel(0, 10, 25)).toBe(
        tasksAr.list.paginator.range
          .replace('{{start}}', digits.format(1))
          .replace('{{end}}', digits.format(10))
          .replace('{{total}}', digits.format(25)),
      );
    });
  });
});
