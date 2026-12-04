import tokensScss from '../../../styles/_tokens.scss' with { loader: 'text' };
import {
  COLORS,
  ColorName,
  contrastRatio,
  cssVariableOf,
  FIGMA_TEXT_PAIRS,
  NON_TEXT_PAIRS,
  parseHexColor,
  relativeLuminance,
  TEXT_PAIRS,
  WCAG_AA_NON_TEXT,
  WCAG_AA_TEXT,
} from './tokens';

describe('contrastRatio', () => {
  it('is 21 for black on white and 1 for a colour on itself', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrastRatio('#1976d2', '#1976d2')).toBe(1);
  });

  it('does not depend on which colour is the foreground', () => {
    expect(contrastRatio('#212121', '#f5f7fa')).toBe(contrastRatio('#f5f7fa', '#212121'));
  });

  it('accepts shorthand and upper-case hex', () => {
    expect(contrastRatio('#FFF', '#000')).toBeCloseTo(21, 5);
    expect(contrastRatio('#1976D2', '#FFFFFF')).toBe(contrastRatio('#1976d2', '#ffffff'));
  });

  it('matches the ratios DESIGN 8.1 documents: white on Figma blue is 4.60', () => {
    expect(contrastRatio('#ffffff', '#1976d2')).toBeCloseTo(4.6, 2);
  });

  it('is not rounded up: a pair just under 4.5 stays under it', () => {
    // #767676 on white is the classic 4.54:1; #777777 on white is the classic 4.48:1.
    expect(contrastRatio('#767676', '#ffffff')).toBeGreaterThanOrEqual(WCAG_AA_TEXT);
    expect(contrastRatio('#777777', '#ffffff')).toBeLessThan(WCAG_AA_TEXT);
  });

  it.each(['red', '#12345', '#1234567', 'rgba(0, 0, 0, 0.5)', ''])(
    'refuses %j, because it is not a hex colour',
    (value) => {
      expect(() => contrastRatio(value, '#ffffff')).toThrowError(/Not a hex colour/);
    },
  );
});

describe('relativeLuminance and parseHexColor', () => {
  it('puts black at 0 and white at 1', () => {
    expect(relativeLuminance('#000000')).toBe(0);
    expect(relativeLuminance('#ffffff')).toBeCloseTo(1, 10);
  });

  it('reads channels from long and short notation', () => {
    expect(parseHexColor('#1976d2')).toEqual([25, 118, 210]);
    expect(parseHexColor('#0af')).toEqual([0, 170, 255]);
    expect(parseHexColor(' #FFFFFF ')).toEqual([255, 255, 255]);
  });
});

describe('shipped colours (DESIGN 8.1)', () => {
  it.each(TEXT_PAIRS)('$name is at least 4.5:1', ({ foreground, background }) => {
    expect(contrastRatio(foreground, background)).toBeGreaterThanOrEqual(WCAG_AA_TEXT);
  });

  it.each(NON_TEXT_PAIRS)('$name is at least 3:1', ({ foreground, background }) => {
    expect(contrastRatio(foreground, background)).toBeGreaterThanOrEqual(WCAG_AA_NON_TEXT);
  });

  it('covers every text colour token against at least one background', () => {
    const used = new Set(TEXT_PAIRS.map((pair) => pair.foreground));

    for (const name of [
      'text',
      'textMuted',
      'textMutedStrong',
      'successText',
      'dangerText',
      'warningText',
    ] as const) {
      expect(used, name).toContain(COLORS[name]);
    }
  });

  describe('why Figma’s own colours were changed', () => {
    it.each(FIGMA_TEXT_PAIRS)(
      '$name measures $documentedRatio:1 in Figma, which is not enough',
      ({ foreground, background, documentedRatio }) => {
        const ratio = contrastRatio(foreground, background);

        expect(ratio).toBeCloseTo(documentedRatio, 2);
        expect(ratio).toBeLessThan(WCAG_AA_TEXT);
      },
    );

    it('has a Medium badge colour darker than the #B35A00 that DESIGN 8.1 proposes, which is only 4.37:1', () => {
      expect(contrastRatio('#b35a00', COLORS.warningBg)).toBeCloseTo(4.37, 2);
      expect(contrastRatio('#b35a00', COLORS.warningBg)).toBeLessThan(WCAG_AA_TEXT);
      expect(contrastRatio(COLORS.warningText, COLORS.warningBg)).toBeGreaterThanOrEqual(
        WCAG_AA_TEXT,
      );
      expect(relativeLuminance(COLORS.warningText)).toBeLessThan(relativeLuminance('#b35a00'));
    });
  });
});

describe('_tokens.scss', () => {
  /** The `--tms-color-*` declarations of the stylesheet, comments removed. */
  function declaredColors(): Map<string, string> {
    const withoutComments = tokensScss.replace(/\/\/.*$/gm, '');
    const declarations = withoutComments.matchAll(/(--tms-color-[a-z-]+)\s*:\s*([^;]+);/g);
    return new Map([...declarations].map(([, name, value]) => [name, value.trim().toLowerCase()]));
  }

  it.each(Object.entries(COLORS) as [ColorName, string][])(
    'gives %s the value that tokens.ts has',
    (name, value) => {
      expect(declaredColors().get(cssVariableOf(name))).toBe(value.toLowerCase());
    },
  );

  it('declares no colour that tokens.ts does not know, so a new colour is checked for contrast', () => {
    const known = new Set((Object.keys(COLORS) as ColorName[]).map(cssVariableOf));

    expect([...declaredColors().keys()].filter((name) => !known.has(name))).toEqual([]);
  });

  it('names the variable of a colour in kebab case', () => {
    expect(cssVariableOf('textMutedStrong')).toBe('--tms-color-text-muted-strong');
    expect(cssVariableOf('primary')).toBe('--tms-color-primary');
  });
});
