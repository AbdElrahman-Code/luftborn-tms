import { ValidationErrors } from '@angular/forms';

/** A validation message as a translation key (scope `tasks`) and the values it interpolates. */
export interface FieldError {
  readonly key: string;
  readonly params: Readonly<Record<string, number | string>>;
}

/**
 * Which error to show when several are set at once, most useful first. A date the datepicker
 * could not parse, for instance, also leaves the control empty, and "enter a valid date" says more
 * than "this field is required".
 */
const ERROR_ORDER = [
  'matDatepickerParse',
  'required',
  'notBlank',
  'trimmedMinLength',
  'minlength',
  'maxlength',
  'notInPast',
  'maxItems',
  'uniqueTags',
] as const;

const asNumber = (value: unknown): number => (typeof value === 'number' ? value : 0);

const PARAMS: Record<string, (detail: unknown) => Record<string, number>> = {
  trimmedMinLength: (detail) => ({
    min: asNumber((detail as { requiredLength?: number }).requiredLength),
  }),
  minlength: (detail) => ({
    min: asNumber((detail as { requiredLength?: number }).requiredLength),
  }),
  maxlength: (detail) => ({
    max: asNumber((detail as { requiredLength?: number }).requiredLength),
  }),
  maxItems: (detail) => ({ max: asNumber((detail as { max?: number }).max) }),
};

const KEYS: Record<(typeof ERROR_ORDER)[number], string> = {
  matDatepickerParse: 'tasks.form.errors.matDatepickerParse',
  required: 'tasks.form.errors.required',
  notBlank: 'tasks.form.errors.notBlank',
  trimmedMinLength: 'tasks.form.errors.minLength',
  minlength: 'tasks.form.errors.minLength',
  maxlength: 'tasks.form.errors.maxLength',
  notInPast: 'tasks.form.errors.notInPast',
  maxItems: 'tasks.form.errors.maxItems',
  uniqueTags: 'tasks.form.errors.uniqueTags',
};

/**
 * The one message to show under a field, or `undefined` when the field has no error (or only one
 * this form does not know how to word).
 */
export function firstFieldError(
  errors: ValidationErrors | null | undefined,
): FieldError | undefined {
  if (!errors) {
    return undefined;
  }
  const name = ERROR_ORDER.find((candidate) => candidate in errors);
  if (!name) {
    return undefined;
  }
  return { key: KEYS[name], params: PARAMS[name]?.(errors[name]) ?? {} };
}
