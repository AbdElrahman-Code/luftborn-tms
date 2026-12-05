import { makeTask, makeTasks, MIKE, SARAH } from '../../../../testing/task-fixtures';
import { Task } from './task';
import {
  buildSearchIndex,
  filterTasks,
  isFiltering,
  NO_FILTERS,
  normalizeText,
  TaskFilters,
} from './task-search';

const ids = (tasks: readonly Task[]): string[] => tasks.map((task) => task.id);
const withFilters = (changes: Partial<TaskFilters>): TaskFilters => ({ ...NO_FILTERS, ...changes });

describe('task search', () => {
  describe('normalizeText', () => {
    it('lower-cases', () => {
      expect(normalizeText('Fix Critical LOGIN Bug')).toBe('fix critical login bug');
    });

    it('strips Latin diacritics', () => {
      expect(normalizeText('Résumé Crème Brûlée à la Zoë')).toBe('resume creme brulee a la zoe');
    });

    it('strips Arabic short-vowel marks and keeps the letters', () => {
      expect(normalizeText('مَرْحَباً بِكُم')).toBe('مرحبا بكم');
    });

    it('leaves text without marks alone', () => {
      expect(normalizeText('تحديث الوثيقة 2026')).toBe('تحديث الوثيقة 2026');
    });

    it('folds hamza-carrying Arabic letters onto their base letter', () => {
      expect(normalizeText('أحمد إبراهيم آمنة مؤمن رئيس')).toBe('احمد ابراهيم امنة مومن رييس');
    });
  });

  describe('isFiltering', () => {
    it('is false with no filters', () => {
      expect(isFiltering(NO_FILTERS)).toBe(false);
    });

    it.each<[string, Partial<TaskFilters>]>([
      ['a status', { status: 'done' }],
      ['a priority', { priority: 'low' }],
      ['an assignee', { assigneeId: 'user-002' }],
      ['a search query', { query: 'budget' }],
    ])('is true with %s', (_label, changes) => {
      expect(isFiltering(withFilters(changes))).toBe(true);
    });

    it('ignores a query that is only whitespace', () => {
      expect(isFiltering(withFilters({ query: '   \t ' }))).toBe(false);
    });
  });

  describe('buildSearchIndex', () => {
    it('keys the normalised title and description by task id', () => {
      const index = buildSearchIndex([
        makeTask({ id: 'task-9', title: 'Café Menu', description: 'Résumé' }),
      ]);

      expect(index.get('task-9')).toBe('cafe menu resume');
    });
  });

  describe('filterTasks', () => {
    const tasks = makeTasks();

    it('returns every task, in order, when nothing is filtered', () => {
      expect(ids(filterTasks(tasks, NO_FILTERS))).toEqual(ids(tasks));
    });

    it('filters by status', () => {
      expect(ids(filterTasks(tasks, withFilters({ status: 'in_progress' })))).toEqual([
        'task-3',
        'task-4',
      ]);
    });

    it('filters by priority', () => {
      expect(ids(filterTasks(tasks, withFilters({ priority: 'high' })))).toEqual([
        'task-1',
        'task-3',
        'task-5',
      ]);
    });

    it('filters by assignee', () => {
      expect(ids(filterTasks(tasks, withFilters({ assigneeId: SARAH.id })))).toEqual([
        'task-2',
        'task-5',
      ]);
    });

    it('requires every filter to match', () => {
      expect(
        ids(
          filterTasks(
            tasks,
            withFilters({ status: 'done', priority: 'medium', assigneeId: MIKE.id }),
          ),
        ),
      ).toEqual(['task-6']);
      expect(filterTasks(tasks, withFilters({ status: 'todo', priority: 'low' }))).toEqual([]);
    });

    describe('with a search query', () => {
      it('looks in the title, ignoring case', () => {
        expect(ids(filterTasks(tasks, withFilters({ query: 'LOGIN' })))).toEqual(['task-5']);
      });

      it('looks in the description too', () => {
        expect(ids(filterTasks(tasks, withFilters({ query: 'v2 release' })))).toEqual(['task-2']);
      });

      it('matches a part of a word', () => {
        expect(ids(filterTasks(tasks, withFilters({ query: 'authent' })))).toEqual(['task-3']);
      });

      it('ignores diacritics on either side', () => {
        const accented = [makeTask({ id: 'task-a', title: 'Café menu redesign', description: '' })];

        expect(ids(filterTasks(accented, withFilters({ query: 'cafe' })))).toEqual(['task-a']);
        expect(ids(filterTasks(accented, withFilters({ query: 'CAFÉ' })))).toEqual(['task-a']);
      });

      it('finds Arabic text with or without its short-vowel marks', () => {
        const arabic = [makeTask({ id: 'task-ar', title: 'تحديث الوَثَائِق', description: '' })];

        expect(ids(filterTasks(arabic, withFilters({ query: 'الوثائق' })))).toEqual(['task-ar']);
        expect(ids(filterTasks(arabic, withFilters({ query: 'الوَثَائِق' })))).toEqual(['task-ar']);
      });

      it('finds an Arabic name whichever way its alef is written', () => {
        const arabic = [makeTask({ id: 'task-ar', title: 'مراجعة أحمد', description: '' })];

        expect(ids(filterTasks(arabic, withFilters({ query: 'احمد' })))).toEqual(['task-ar']);
        expect(ids(filterTasks(arabic, withFilters({ query: 'أحمد' })))).toEqual(['task-ar']);
      });

      it('needs every word of a multi-word query, in any order', () => {
        expect(ids(filterTasks(tasks, withFilters({ query: 'bug critical' })))).toEqual(['task-5']);
        expect(filterTasks(tasks, withFilters({ query: 'critical budget' }))).toEqual([]);
      });

      it('treats a blank query as no query', () => {
        expect(filterTasks(tasks, withFilters({ query: '   ' }))).toHaveLength(tasks.length);
      });

      it('combines with the other filters', () => {
        expect(ids(filterTasks(tasks, withFilters({ query: 'pipeline', status: 'done' })))).toEqual(
          ['task-6'],
        );
        expect(filterTasks(tasks, withFilters({ query: 'budget', status: 'done' }))).toEqual([]);
      });

      it('uses an index it is given instead of rebuilding one', () => {
        const index = new Map([['task-1', 'only this text']]);

        expect(ids(filterTasks(tasks, withFilters({ query: 'only' }), index))).toEqual(['task-1']);
      });

      it('finds nothing for a task missing from the index', () => {
        expect(filterTasks(tasks, withFilters({ query: 'budget' }), new Map())).toEqual([]);
      });
    });

    it('does not modify the list it is given', () => {
      const copy = [...tasks];

      filterTasks(tasks, withFilters({ status: 'done' }));

      expect(tasks).toEqual(copy);
    });
  });
});
