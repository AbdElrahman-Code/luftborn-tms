import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

import { daysBetween, formatDateOnly } from '../domain/date-only';
import { normalizeText } from '../domain/task-search';

/**
 * Fails text that is not empty but holds nothing except whitespace.
 *
 * An empty string is left to `Validators.required`, so a blank field reports one error, not two.
 *
 * @returns `{ notBlank: true }` when the value is whitespace only, otherwise `null`.
 */
export const notBlank: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const value: unknown = control.value;
  return typeof value === 'string' && value.length > 0 && value.trim().length === 0
    ? { notBlank: true }
    : null;
};

/**
 * `Validators.minLength` counts spaces, so "a  " satisfies a minimum of three. This one counts the
 * trimmed text, which is what is saved. Empty text is left to `Validators.required`.
 *
 * @param min The least number of characters, after trimming, that is accepted.
 * @returns `{ trimmedMinLength: { requiredLength, actualLength } }` when too short, else `null`.
 */
export function trimmedMinLength(min: number): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value: unknown = control.value;
    if (typeof value !== 'string') {
      return null;
    }
    const actualLength = value.trim().length;
    return actualLength > 0 && actualLength < min
      ? { trimmedMinLength: { requiredLength: min, actualLength } }
      : null;
  };
}

/** Options of {@link notInPast}. */
export interface NotInPastOptions {
  /** The reference "now". Injectable so tests do not depend on the real clock. */
  readonly today?: () => Date;

  /**
   * A day that stays acceptable even though it is in the past: the due date a task being edited
   * already has. An overdue task can then be saved without moving its date, while any other past
   * date is still refused.
   */
  readonly unchangedFrom?: Date | null;
}

/**
 * Fails a date that falls before today, comparing calendar days in local time: today itself is
 * fine, whatever the time of day.
 *
 * A control that holds no date (empty, or a datepicker that could not parse the text) passes; the
 * `required` validator and the datepicker's own parse error cover those.
 *
 * @returns `{ notInPast: { min, actual } }` with both days as `YYYY-MM-DD`, or `null`.
 */
export function notInPast({
  today = () => new Date(),
  unchangedFrom = null,
}: NotInPastOptions = {}): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value: unknown = control.value;
    if (!(value instanceof Date) || Number.isNaN(value.getTime())) {
      return null;
    }
    if (unchangedFrom && daysBetween(unchangedFrom, value) === 0) {
      return null;
    }
    const now = today();
    return daysBetween(now, value) < 0
      ? { notInPast: { min: formatDateOnly(now), actual: formatDateOnly(value) } }
      : null;
  };
}

/**
 * Fails a list that holds more than `max` entries. It reads the control's value, so it works on a
 * `FormArray` as well as on a control that holds an array.
 *
 * @returns `{ maxItems: { max, actual } }` when over the limit, else `null`.
 */
export function maxItems(max: number): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value: unknown = control.value;
    return Array.isArray(value) && value.length > max
      ? { maxItems: { max, actual: value.length } }
      : null;
  };
}

/**
 * Fails a list of tags in which the same tag appears twice. Tags are compared without regard to
 * case, accents or surrounding spaces, the way search compares them, so "Design" and " design "
 * clash. Blank entries are ignored.
 *
 * @returns `{ uniqueTags: { duplicates } }` naming each repeated tag once, as it was first typed.
 */
export const uniqueTags: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const value: unknown = control.value;
  if (!Array.isArray(value)) {
    return null;
  }
  const firstSpelling = new Map<string, string>();
  const duplicates = new Set<string>();
  for (const entry of value) {
    const tag = typeof entry === 'string' ? entry.trim() : '';
    if (tag === '') {
      continue;
    }
    const key = normalizeText(tag);
    const first = firstSpelling.get(key);
    if (first === undefined) {
      firstSpelling.set(key, tag);
    } else {
      duplicates.add(first);
    }
  }
  return duplicates.size > 0 ? { uniqueTags: { duplicates: [...duplicates] } } : null;
};
