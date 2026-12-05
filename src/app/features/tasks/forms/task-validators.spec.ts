import { FormArray, FormControl } from '@angular/forms';

import { maxItems, notBlank, notInPast, trimmedMinLength, uniqueTags } from './task-validators';

/** Friday 4 December 2026, local noon: a fixed clock for the date rule. */
const TODAY = new Date(2026, 11, 4, 12, 0, 0);
const clock = (): Date => TODAY;

describe('task validators', () => {
  describe('notBlank', () => {
    it.each(['Write tests', ' a ', 'x'])('accepts %j', (value) => {
      expect(notBlank(new FormControl(value))).toBeNull();
    });

    it.each([' ', '   ', '\t', '\n  \t'])('rejects whitespace only: %j', (value) => {
      expect(notBlank(new FormControl(value))).toEqual({ notBlank: true });
    });

    it('leaves an empty string to required', () => {
      expect(notBlank(new FormControl(''))).toBeNull();
    });

    it.each([null, undefined, 0, 12, [], {}])('ignores a value that is not text: %j', (value) => {
      expect(notBlank(new FormControl(value))).toBeNull();
    });
  });

  describe('trimmedMinLength', () => {
    const atLeastThree = trimmedMinLength(3);

    it.each(['abc', 'abcd', '  abc  ', ' a b '])('accepts %j', (value) => {
      expect(atLeastThree(new FormControl(value))).toBeNull();
    });

    it.each([
      ['a', 1],
      ['ab', 2],
      ['  ab  ', 2],
      ['a  ', 1],
    ])('rejects %j, which is %i characters once trimmed', (value, actualLength) => {
      expect(atLeastThree(new FormControl(value))).toEqual({
        trimmedMinLength: { requiredLength: 3, actualLength },
      });
    });

    it('leaves empty and whitespace-only text to required and notBlank', () => {
      expect(atLeastThree(new FormControl(''))).toBeNull();
      expect(atLeastThree(new FormControl('    '))).toBeNull();
    });

    it.each([null, undefined, 5, ['a']])('ignores a value that is not text: %j', (value) => {
      expect(atLeastThree(new FormControl(value))).toBeNull();
    });
  });

  describe('notInPast', () => {
    const dayOffset = (days: number, hour = 0): Date => new Date(2026, 11, 4 + days, hour);

    it('accepts today, whatever the time of day', () => {
      const validate = notInPast({ today: clock });

      expect(validate(new FormControl(dayOffset(0, 0)))).toBeNull();
      expect(validate(new FormControl(dayOffset(0, 23)))).toBeNull();
    });

    it('accepts any later day', () => {
      expect(notInPast({ today: clock })(new FormControl(dayOffset(1)))).toBeNull();
      expect(notInPast({ today: clock })(new FormControl(dayOffset(400)))).toBeNull();
    });

    it('rejects yesterday, even a moment before midnight', () => {
      const validate = notInPast({ today: clock });

      expect(validate(new FormControl(dayOffset(-1, 23)))).toEqual({
        notInPast: { min: '2026-12-04', actual: '2026-12-03' },
      });
    });

    it('rejects a day far in the past', () => {
      expect(notInPast({ today: clock })(new FormControl(new Date(2020, 0, 1)))).toEqual({
        notInPast: { min: '2026-12-04', actual: '2020-01-01' },
      });
    });

    it('is not fooled by a clock late in the evening', () => {
      const evening = (): Date => new Date(2026, 11, 4, 23, 59, 59);

      expect(notInPast({ today: evening })(new FormControl(dayOffset(0)))).toBeNull();
      expect(notInPast({ today: evening })(new FormControl(dayOffset(-1)))).not.toBeNull();
    });

    it('uses the real clock when none is given', () => {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 2);

      expect(notInPast()(new FormControl(new Date()))).toBeNull();
      expect(notInPast()(new FormControl(yesterday))).not.toBeNull();
    });

    describe('for a date the task already has', () => {
      const original = dayOffset(-10);
      const validate = notInPast({ today: clock, unchangedFrom: original });

      it('accepts it, though it is in the past', () => {
        expect(validate(new FormControl(dayOffset(-10, 15)))).toBeNull();
      });

      it('still rejects any other past date', () => {
        expect(validate(new FormControl(dayOffset(-9)))).not.toBeNull();
        expect(validate(new FormControl(dayOffset(-11)))).not.toBeNull();
      });

      it('accepts a move to today or later', () => {
        expect(validate(new FormControl(dayOffset(0)))).toBeNull();
        expect(validate(new FormControl(dayOffset(30)))).toBeNull();
      });

      it('is just as strict when the original is unknown', () => {
        const strict = notInPast({ today: clock, unchangedFrom: null });

        expect(strict(new FormControl(original))).not.toBeNull();
      });
    });

    it.each([null, undefined, '', '2026-12-01', 20261201, new Date(Number.NaN)])(
      'passes a value that holds no usable date: %j',
      (value) => {
        expect(notInPast({ today: clock })(new FormControl(value))).toBeNull();
      },
    );
  });

  describe('maxItems', () => {
    const atMostTwo = maxItems(2);

    it.each([[[]], [['a']], [['a', 'b']]])('accepts %j', (value) => {
      expect(atMostTwo(new FormControl(value))).toBeNull();
    });

    it('rejects a longer list and reports the numbers', () => {
      expect(atMostTwo(new FormControl(['a', 'b', 'c']))).toEqual({
        maxItems: { max: 2, actual: 3 },
      });
    });

    it('reads the value of a form array', () => {
      const tags = new FormArray([
        new FormControl('a'),
        new FormControl('b'),
        new FormControl('c'),
      ]);

      expect(atMostTwo(tags)).toEqual({ maxItems: { max: 2, actual: 3 } });
    });

    it.each([null, undefined, 'abc', 3])('ignores a value that is not a list: %j', (value) => {
      expect(atMostTwo(new FormControl(value))).toBeNull();
    });
  });

  describe('uniqueTags', () => {
    it.each([[[]], [['Design']], [['Design', 'Backend', 'Urgent']]])('accepts %j', (value) => {
      expect(uniqueTags(new FormControl(value))).toBeNull();
    });

    it('rejects the same tag twice and names it', () => {
      expect(uniqueTags(new FormControl(['Design', 'Backend', 'Design']))).toEqual({
        uniqueTags: { duplicates: ['Design'] },
      });
    });

    it('compares without regard to case or surrounding spaces', () => {
      expect(uniqueTags(new FormControl(['Design', ' design ']))).toEqual({
        uniqueTags: { duplicates: ['Design'] },
      });
    });

    it('compares without regard to accents', () => {
      expect(uniqueTags(new FormControl(['Café', 'cafe']))).not.toBeNull();
    });

    it('names each repeated tag once, however often it repeats', () => {
      const errors = uniqueTags(new FormControl(['a', 'A', 'a', 'b', 'B']));

      expect(errors).toEqual({ uniqueTags: { duplicates: ['a', 'b'] } });
    });

    it('ignores blank entries', () => {
      expect(uniqueTags(new FormControl(['', ' ', '  ']))).toBeNull();
    });

    it('ignores entries that are not text', () => {
      expect(uniqueTags(new FormControl([1, 1, null]))).toBeNull();
    });

    it('reads the value of a form array', () => {
      const tags = new FormArray([new FormControl('x'), new FormControl('X')]);

      expect(uniqueTags(tags)).not.toBeNull();
    });

    it.each([null, undefined, 'abc'])('ignores a value that is not a list: %j', (value) => {
      expect(uniqueTags(new FormControl(value))).toBeNull();
    });
  });
});
