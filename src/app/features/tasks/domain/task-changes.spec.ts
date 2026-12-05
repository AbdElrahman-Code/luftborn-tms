import { draftOf, makeTask, MIKE } from '../../../../testing/task-fixtures';
import { TaskDraft } from './task';
import { completeDraft, hasContentChanges, resolveCompletedAt, withStatus } from './task-changes';

const NOW = new Date('2026-12-04T10:30:00.000Z');
const NOW_ISO = '2026-12-04T10:30:00.000Z';

describe('task changes', () => {
  describe('resolveCompletedAt', () => {
    it('is absent for every status but done', () => {
      expect(resolveCompletedAt('todo', undefined, NOW)).toBeUndefined();
      expect(
        resolveCompletedAt('in_progress', makeTask({ status: 'done', completedAt: 'x' }), NOW),
      ).toBeUndefined();
    });

    it('stamps the moment a task enters done', () => {
      expect(resolveCompletedAt('done', makeTask({ status: 'in_progress' }), NOW)).toBe(NOW_ISO);
    });

    it('stamps a task created straight into done', () => {
      expect(resolveCompletedAt('done', undefined, NOW)).toBe(NOW_ISO);
    });

    it('keeps the original stamp while a task stays done', () => {
      const previous = makeTask({ status: 'done', completedAt: '2026-12-01T08:00:00.000Z' });

      expect(resolveCompletedAt('done', previous, NOW)).toBe('2026-12-01T08:00:00.000Z');
    });

    it('stamps a done task that never had one', () => {
      expect(resolveCompletedAt('done', makeTask({ status: 'done' }), NOW)).toBe(NOW_ISO);
    });
  });

  describe('withStatus', () => {
    it('returns the very same task when the status does not change', () => {
      const task = makeTask({ status: 'todo' });

      expect(withStatus(task, 'todo', NOW)).toBe(task);
    });

    it('stamps completedAt when the task becomes done', () => {
      const result = withStatus(makeTask({ status: 'in_progress' }), 'done', NOW);

      expect(result).toMatchObject({ status: 'done', completedAt: NOW_ISO });
    });

    it('removes the completedAt key when the task leaves done', () => {
      const result = withStatus(makeTask({ status: 'done', completedAt: NOW_ISO }), 'todo', NOW);

      expect(result.status).toBe('todo');
      expect('completedAt' in result).toBe(false);
    });

    it('does not modify the task it is given', () => {
      const task = makeTask({ status: 'done', completedAt: NOW_ISO });

      withStatus(task, 'in_progress', NOW);

      expect(task).toMatchObject({ status: 'done', completedAt: NOW_ISO });
    });

    it('moves between two open states without a completedAt', () => {
      const result = withStatus(makeTask({ status: 'todo' }), 'in_progress', NOW);

      expect('completedAt' in result).toBe(false);
    });

    it('defaults the clock to the real now', () => {
      const result = withStatus(makeTask({ status: 'todo' }), 'done');

      expect(Date.parse(result.completedAt ?? '')).toBeGreaterThan(Date.now() - 5_000);
    });
  });

  describe('completeDraft', () => {
    it('stamps a draft that moves a task into done', () => {
      const previous = makeTask({ status: 'todo' });

      expect(completeDraft(draftOf(previous, { status: 'done' }), previous, NOW).completedAt).toBe(
        NOW_ISO,
      );
    });

    it('stamps a draft for a task being created as done', () => {
      const draft = draftOf(makeTask({ status: 'done' }));

      expect(completeDraft(draft, undefined, NOW).completedAt).toBe(NOW_ISO);
    });

    it('keeps the stamp of a task that stays done', () => {
      const previous = makeTask({ status: 'done', completedAt: '2026-12-01T08:00:00.000Z' });

      expect(completeDraft(draftOf(previous), previous, NOW).completedAt).toBe(
        '2026-12-01T08:00:00.000Z',
      );
    });

    it('removes a stale completedAt from a draft that leaves done', () => {
      const previous = makeTask({ status: 'done', completedAt: NOW_ISO });
      const draft = draftOf(previous, { status: 'in_progress' });

      expect('completedAt' in completeDraft(draft, previous, NOW)).toBe(false);
    });

    it('does not modify the draft it is given', () => {
      const previous = makeTask({ status: 'todo' });
      const draft = draftOf(previous, { status: 'done' });

      completeDraft(draft, previous, NOW);

      expect('completedAt' in draft).toBe(false);
    });
  });

  describe('hasContentChanges', () => {
    const task = makeTask({ tags: ['Design', 'UX'] });

    it('is false for a draft that says what the task already says', () => {
      expect(hasContentChanges(task, draftOf(task))).toBe(false);
    });

    it('is false when only the status differs', () => {
      expect(hasContentChanges(task, draftOf(task, { status: 'done' }))).toBe(false);
    });

    it.each<[string, Partial<TaskDraft>]>([
      ['title', { title: 'Another title' }],
      ['description', { description: 'Another description' }],
      ['priority', { priority: 'low' }],
      ['due date', { dueDate: '2027-01-01' }],
      ['assignee', { assignee: MIKE }],
      ['a tag added', { tags: ['Design', 'UX', 'Extra'] }],
      ['a tag removed', { tags: ['Design'] }],
      ['a tag replaced', { tags: ['Design', 'Research'] }],
      ['the tags reordered', { tags: ['UX', 'Design'] }],
    ])('is true when the %s differs', (_label, changes) => {
      expect(hasContentChanges(task, draftOf(task, changes))).toBe(true);
    });
  });
});
