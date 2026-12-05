import { firstFieldError } from './task-form-errors';

describe('firstFieldError', () => {
  it.each([null, undefined, {}])('is undefined when there is no error: %j', (errors) => {
    expect(firstFieldError(errors)).toBeUndefined();
  });

  it('is undefined for an error the form does not know how to word', () => {
    expect(firstFieldError({ somethingElse: true })).toBeUndefined();
  });

  it.each([
    ['required', { required: true }, 'tasks.form.errors.required', {}],
    ['notBlank', { notBlank: true }, 'tasks.form.errors.notBlank', {}],
    [
      'trimmedMinLength',
      { trimmedMinLength: { requiredLength: 3, actualLength: 1 } },
      'tasks.form.errors.minLength',
      { min: 3 },
    ],
    [
      'minlength',
      { minlength: { requiredLength: 4, actualLength: 1 } },
      'tasks.form.errors.minLength',
      { min: 4 },
    ],
    [
      'maxlength',
      { maxlength: { requiredLength: 120, actualLength: 130 } },
      'tasks.form.errors.maxLength',
      { max: 120 },
    ],
    ['notInPast', { notInPast: { min: 'a', actual: 'b' } }, 'tasks.form.errors.notInPast', {}],
    [
      'matDatepickerParse',
      { matDatepickerParse: { text: 'abc' } },
      'tasks.form.errors.matDatepickerParse',
      {},
    ],
    ['maxItems', { maxItems: { max: 5, actual: 6 } }, 'tasks.form.errors.maxItems', { max: 5 }],
    ['uniqueTags', { uniqueTags: { duplicates: ['a'] } }, 'tasks.form.errors.uniqueTags', {}],
  ])('words %s', (_name, errors, key, params) => {
    expect(firstFieldError(errors)).toEqual({ key, params });
  });

  it('falls back to a zero when the detail is malformed', () => {
    expect(firstFieldError({ maxlength: true })).toEqual({
      key: 'tasks.form.errors.maxLength',
      params: { max: 0 },
    });
  });

  it('prefers the parse error of the datepicker over "required"', () => {
    expect(firstFieldError({ required: true, matDatepickerParse: { text: 'abc' } })?.key).toBe(
      'tasks.form.errors.matDatepickerParse',
    );
  });

  it('shows "required" before the others and "not blank" before the length', () => {
    expect(firstFieldError({ trimmedMinLength: {}, required: true })?.key).toBe(
      'tasks.form.errors.required',
    );
    expect(firstFieldError({ trimmedMinLength: {}, notBlank: true })?.key).toBe(
      'tasks.form.errors.notBlank',
    );
  });
});
