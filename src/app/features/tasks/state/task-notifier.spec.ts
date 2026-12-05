import { TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { TranslocoService } from '@jsverse/transloco';

import { provideTasksTestTransloco } from '../../../../testing/tasks-transloco';
import { AppError } from '../../../core/http/app-error';
import { SNACKBAR_DURATION_MS, TaskNotifier } from './task-notifier';

describe('TaskNotifier', () => {
  let notifier: TaskNotifier;
  let transloco: TranslocoService;
  let open: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideTasksTestTransloco()] });
    notifier = TestBed.inject(TaskNotifier);
    transloco = TestBed.inject(TranslocoService);
    open = vi.spyOn(TestBed.inject(MatSnackBar), 'open').mockReturnValue(undefined as never);
  });

  afterEach(() => vi.restoreAllMocks());

  describe('translate', () => {
    it('loads the tasks scope on demand and translates a key of it', async () => {
      await expect(notifier.translate('snackbar.dismiss')).resolves.toBe('Dismiss');
    });

    it('fills in the parameters', async () => {
      await expect(notifier.translate('snackbar.created', { title: 'Write tests' })).resolves.toBe(
        'Created “Write tests”',
      );
    });

    it('follows the active language', async () => {
      transloco.setActiveLang('ar');

      await expect(notifier.translate('snackbar.dismiss')).resolves.toBe('إغلاق');
    });

    it('returns the key itself when the translations cannot be loaded', async () => {
      transloco.setActiveLang('xx');

      await expect(notifier.translate('snackbar.dismiss')).resolves.toBe('snackbar.dismiss');
    });
  });

  describe('show', () => {
    it('opens a polite snackbar with a Dismiss action that closes by itself', async () => {
      await notifier.show('snackbar.deleted', { title: 'Write tests' });

      expect(open).toHaveBeenCalledExactlyOnceWith('Deleted “Write tests”', 'Dismiss', {
        duration: SNACKBAR_DURATION_MS,
        politeness: 'polite',
      });
    });

    it('stays on screen for four seconds', () => {
      expect(SNACKBAR_DURATION_MS).toBe(4000);
    });
  });

  describe('showError', () => {
    it('explains the cause of an HTTP failure', async () => {
      const error = new AppError({ kind: 'server', status: 500, message: 'x', url: null });

      await notifier.showError('snackbar.moveFailed', { title: 'Write tests' }, error);

      expect(open.mock.calls[0][0]).toBe(
        'Could not move “Write tests”. The server had a problem. Try again in a moment.',
      );
    });

    it('uses the generic cause for anything else', async () => {
      await notifier.showError('snackbar.deleteFailed', { title: 'Write tests' }, new Error('?'));

      expect(open.mock.calls[0][0]).toBe('Could not delete “Write tests”. Something went wrong.');
    });

    it('speaks Arabic when the language is Arabic', async () => {
      transloco.setActiveLang('ar');
      const error = new AppError({ kind: 'network', status: 0, message: 'x', url: null });

      await notifier.showError('snackbar.moveFailed', { title: 'مهمة' }, error);

      expect(open.mock.calls[0][0]).toBe(
        'تعذّر نقل «مهمة». تعذّر الوصول إلى الخادم. تحقق من اتصالك بالإنترنت.',
      );
    });
  });
});
