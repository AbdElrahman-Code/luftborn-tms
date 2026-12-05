import { TestBed } from '@angular/core/testing';
import { FormControl, NonNullableFormBuilder } from '@angular/forms';

import { draftOf, JOHN, makeTask, SARAH, USERS } from '../../../../testing/task-fixtures';
import { TaskDraft } from '../domain/task';
import {
  createTaskForm,
  DESCRIPTION_MAX_LENGTH,
  MAX_TAGS,
  TITLE_MAX_LENGTH,
  toTaskDraft,
} from './task-form';

/** Friday 4 December 2026, local noon. */
const TODAY = new Date(2026, 11, 4, 12, 0, 0);
const clock = (): Date => TODAY;

describe('task form', () => {
  let fb: NonNullableFormBuilder;

  beforeEach(() => {
    fb = TestBed.inject(NonNullableFormBuilder);
  });

  /** A create form with everything filled in correctly. */
  function validCreateForm(): ReturnType<typeof createTaskForm> {
    const form = createTaskForm(fb, 'create', {}, clock);
    form.patchValue({
      title: 'Write the report',
      priority: 'high',
      dueDate: new Date(2026, 11, 10),
      assigneeId: JOHN.id,
    });
    return form;
  }

  describe('createTaskForm', () => {
    it('starts a new task with sensible defaults, and invalid until it is filled in', () => {
      const form = createTaskForm(fb, 'create', {}, clock);

      expect(form.getRawValue()).toEqual({
        title: '',
        description: '',
        priority: 'medium',
        status: 'todo',
        dueDate: null,
        assigneeId: '',
        tags: [],
      });
      expect(form.invalid).toBe(true);
    });

    it('takes defaults for a new task, such as the status of the column it was added in', () => {
      const form = createTaskForm(fb, 'create', { status: 'in_progress', priority: 'low' }, clock);

      expect(form.controls.status.value).toBe('in_progress');
      expect(form.controls.priority.value).toBe('low');
    });

    it('fills an edit form from the task', () => {
      const task = makeTask({ tags: ['Design', 'UX'], dueDate: '2026-12-20', assignee: SARAH });

      const form = createTaskForm(fb, 'edit', task, clock);

      expect(form.getRawValue()).toEqual({
        title: task.title,
        description: task.description,
        priority: task.priority,
        status: task.status,
        dueDate: new Date(2026, 11, 20),
        assigneeId: SARAH.id,
        tags: ['Design', 'UX'],
      });
      expect(form.valid).toBe(true);
    });

    it('reads an unreadable due date as no date', () => {
      const form = createTaskForm(fb, 'edit', makeTask({ dueDate: 'soon' }), clock);

      expect(form.controls.dueDate.value).toBeNull();
      expect(form.controls.dueDate.hasError('required')).toBe(true);
    });

    it('updates the text fields on blur, not on every keystroke', () => {
      const form = createTaskForm(fb, 'create', {}, clock);

      expect(form.controls.title.updateOn).toBe('blur');
      expect(form.controls.description.updateOn).toBe('blur');
      expect(form.controls.priority.updateOn).toBe('change');
    });

    describe('title', () => {
      const titleErrors = (value: string): string[] => {
        const form = createTaskForm(fb, 'create', {}, clock);
        form.controls.title.setValue(value);
        return Object.keys(form.controls.title.errors ?? {});
      };

      it('is required', () => {
        expect(titleErrors('')).toEqual(['required']);
      });

      it('cannot be only spaces', () => {
        expect(titleErrors('     ')).toEqual(['notBlank']);
      });

      it('needs three characters once trimmed', () => {
        expect(titleErrors('ab')).toEqual(['trimmedMinLength']);
        expect(titleErrors(' ab ')).toEqual(['trimmedMinLength']);
        expect(titleErrors('abc')).toEqual([]);
        expect(titleErrors('  abc  ')).toEqual([]);
      });

      it('has a ceiling of 120 characters', () => {
        expect(titleErrors('a'.repeat(TITLE_MAX_LENGTH))).toEqual([]);
        expect(titleErrors('a'.repeat(TITLE_MAX_LENGTH + 1))).toEqual(['maxlength']);
      });
    });

    describe('description', () => {
      it('is optional', () => {
        const form = validCreateForm();
        form.controls.description.setValue('');

        expect(form.controls.description.valid).toBe(true);
      });

      it('has a ceiling of 1000 characters', () => {
        const form = validCreateForm();

        form.controls.description.setValue('a'.repeat(DESCRIPTION_MAX_LENGTH));
        expect(form.controls.description.valid).toBe(true);

        form.controls.description.setValue('a'.repeat(DESCRIPTION_MAX_LENGTH + 1));
        expect(form.controls.description.hasError('maxlength')).toBe(true);
      });
    });

    describe('due date of a new task', () => {
      it('is required', () => {
        const form = validCreateForm();
        form.controls.dueDate.setValue(null);

        expect(form.controls.dueDate.hasError('required')).toBe(true);
      });

      it('accepts today and later, refuses the past', () => {
        const form = validCreateForm();

        form.controls.dueDate.setValue(new Date(2026, 11, 4));
        expect(form.controls.dueDate.valid).toBe(true);

        form.controls.dueDate.setValue(new Date(2026, 11, 3));
        expect(form.controls.dueDate.hasError('notInPast')).toBe(true);
      });
    });

    describe('due date of an edited task', () => {
      const overdue = makeTask({ dueDate: '2026-11-20' });

      it('keeps a past date it already has', () => {
        const form = createTaskForm(fb, 'edit', overdue, clock);

        expect(form.controls.dueDate.valid).toBe(true);
        expect(form.valid).toBe(true);
      });

      it('refuses a move to another past date', () => {
        const form = createTaskForm(fb, 'edit', overdue, clock);

        form.controls.dueDate.setValue(new Date(2026, 10, 25));

        expect(form.controls.dueDate.hasError('notInPast')).toBe(true);
      });

      it('accepts a move to today or later, and moving back to the original', () => {
        const form = createTaskForm(fb, 'edit', overdue, clock);

        form.controls.dueDate.setValue(new Date(2026, 11, 4));
        expect(form.controls.dueDate.valid).toBe(true);

        form.controls.dueDate.setValue(new Date(2026, 10, 25));
        form.controls.dueDate.setValue(new Date(2026, 10, 20));
        expect(form.controls.dueDate.valid).toBe(true);
      });
    });

    it('requires an assignee', () => {
      const form = validCreateForm();
      form.controls.assigneeId.setValue('');

      expect(form.controls.assigneeId.hasError('required')).toBe(true);
    });

    describe('tags', () => {
      it('allows up to five', () => {
        const form = validCreateForm();
        for (let i = 0; i < MAX_TAGS; i += 1) {
          form.controls.tags.push(new FormControl(`tag${i}`, { nonNullable: true }));
        }

        expect(form.controls.tags.valid).toBe(true);
      });

      it('refuses a sixth', () => {
        const form = validCreateForm();
        for (let i = 0; i <= MAX_TAGS; i += 1) {
          form.controls.tags.push(new FormControl(`tag${i}`, { nonNullable: true }));
        }

        expect(form.controls.tags.hasError('maxItems')).toBe(true);
        expect(form.invalid).toBe(true);
      });

      it('refuses the same tag twice', () => {
        const form = createTaskForm(fb, 'create', { tags: ['Design', 'design'] }, clock);

        expect(form.controls.tags.hasError('uniqueTags')).toBe(true);
      });
    });

    it('is valid once everything is filled in', () => {
      expect(validCreateForm().valid).toBe(true);
    });
  });

  describe('toTaskDraft', () => {
    it('builds the draft the store saves', () => {
      const form = validCreateForm();
      form.patchValue({
        title: '  Write the report  ',
        description: '  Q4 numbers  ',
        status: 'in_progress',
      });
      form.controls.tags.push(new FormControl(' Finance ', { nonNullable: true }));
      form.controls.tags.push(new FormControl('   ', { nonNullable: true }));

      expect(toTaskDraft(form, USERS)).toEqual<TaskDraft>({
        title: 'Write the report',
        description: 'Q4 numbers',
        status: 'in_progress',
        priority: 'high',
        dueDate: '2026-12-10',
        assignee: JOHN,
        tags: ['Finance'],
      });
    });

    it('round-trips a task through edit mode unchanged', () => {
      const task = makeTask({ tags: ['Design', 'UX'], assignee: SARAH, dueDate: '2026-12-20' });
      const form = createTaskForm(fb, 'edit', task, clock);

      expect(toTaskDraft(form, USERS, task)).toEqual(draftOf(task));
    });

    it('falls back to the assignee the task already has when the user list lacks them', () => {
      const task = makeTask({ assignee: SARAH, dueDate: '2026-12-20' });
      const form = createTaskForm(fb, 'edit', task, clock);

      expect(toTaskDraft(form, [], task).assignee).toEqual(SARAH);
    });

    it('refuses an assignee nobody knows', () => {
      const form = validCreateForm();
      form.controls.assigneeId.setValue('user-999');

      expect(() => toTaskDraft(form, USERS)).toThrow('incomplete');
    });

    it('refuses a form without a due date', () => {
      const form = validCreateForm();
      form.controls.dueDate.setValue(null);

      expect(() => toTaskDraft(form, USERS)).toThrow('incomplete');
    });
  });
});
