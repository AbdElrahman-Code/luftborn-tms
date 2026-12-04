/**
 * The design's colours as values the code can compute with, for the one question CSS cannot
 * answer: is this text readable on this background?
 *
 * `src/styles/_tokens.scss` owns the colours. This file mirrors them, and `tokens.spec.ts` reads
 * the SCSS and fails when the two differ, so the contrast checks below are about what actually
 * ships and cannot pass on stale copies.
 */

/** WCAG 2.1 AA, normal text (1.4.3). */
export const WCAG_AA_TEXT = 4.5;

/** WCAG 2.1 AA, borders of controls and focus indicators (1.4.11). */
export const WCAG_AA_NON_TEXT = 3;

/** Every `--tms-color-*` token; the key `textMutedStrong` is `--tms-color-text-muted-strong`. */
export const COLORS = {
  primary: '#1976d2',
  primaryHover: '#1565c0',
  surface: '#ffffff',
  pageBg: '#f5f7fa',
  border: '#e0e0e0',
  black: '#000000',
  hoverOverlay: 'rgba(0, 0, 0, 0.05)',
  dangerBg: '#ffebee',
  warningBg: '#fff3e0',
  orangeStrong: '#ff6f00',
  // Accents: Figma's values, for borders, shadows and fills. Not for text.
  success: '#388e3c',
  danger: '#d32f2f',
  warning: '#f57c00',
  // Text (DESIGN 8.1).
  text: '#212121',
  textMuted: '#757575',
  textMutedStrong: '#616161',
  successText: '#2e7d32',
  dangerText: '#c62828',
  warningText: '#ae5700',
  successBg: '#e8f5e9',
  dangerStrong: '#b71c1c',
} as const;

export type ColorName = keyof typeof COLORS;

/** The CSS custom property that carries a colour, for example `--tms-color-text-muted-strong`. */
export function cssVariableOf(name: ColorName): string {
  return `--tms-color-${name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`;
}

/** A foreground drawn on a background somewhere in the UI. */
export interface ColorPair {
  /** Where the pair occurs, worded so that it reads as a test name. */
  readonly name: string;
  readonly foreground: string;
  readonly background: string;
}

/** Text as it ships. Every pair has to reach {@link WCAG_AA_TEXT}. */
export const TEXT_PAIRS: readonly ColorPair[] = [
  { name: 'body text on a panel', foreground: COLORS.text, background: COLORS.surface },
  { name: 'body text on the page', foreground: COLORS.text, background: COLORS.pageBg },
  { name: 'body text on an overdue card', foreground: COLORS.text, background: COLORS.dangerBg },
  { name: 'muted text on a panel', foreground: COLORS.textMuted, background: COLORS.surface },
  {
    name: 'muted text on an overdue card',
    foreground: COLORS.textMutedStrong,
    background: COLORS.dangerBg,
  },
  {
    name: 'muted text on the page',
    foreground: COLORS.textMutedStrong,
    background: COLORS.pageBg,
  },
  { name: 'logo title on the header', foreground: COLORS.primary, background: COLORS.surface },
  { name: 'label of a primary button', foreground: COLORS.surface, background: COLORS.primary },
  {
    name: 'label of a hovered primary button',
    foreground: COLORS.surface,
    background: COLORS.primaryHover,
  },
  {
    name: 'label of a destructive button',
    foreground: COLORS.surface,
    background: COLORS.dangerText,
  },
  {
    name: 'label of a hovered destructive button',
    foreground: COLORS.surface,
    background: COLORS.dangerStrong,
  },
  { name: 'High priority badge', foreground: COLORS.dangerText, background: COLORS.dangerBg },
  { name: 'Medium priority badge', foreground: COLORS.warningText, background: COLORS.warningBg },
  { name: 'Low priority badge', foreground: COLORS.successText, background: COLORS.successBg },
  {
    name: 'overdue text on an overdue card',
    foreground: COLORS.dangerText,
    background: COLORS.dangerBg,
  },
  {
    name: 'positive change on a stat card',
    foreground: COLORS.successText,
    background: COLORS.surface,
  },
  {
    name: 'negative change on a stat card',
    foreground: COLORS.dangerText,
    background: COLORS.surface,
  },
  { name: 'error text on a panel', foreground: COLORS.dangerText, background: COLORS.surface },
  {
    name: 'error text on the error container',
    foreground: COLORS.dangerStrong,
    background: COLORS.dangerBg,
  },
];

/** Borders and rings that mark a control. Every pair has to reach {@link WCAG_AA_NON_TEXT}. */
export const NON_TEXT_PAIRS: readonly ColorPair[] = [
  { name: 'focus ring on a panel', foreground: COLORS.primary, background: COLORS.surface },
  { name: 'focus ring on the page', foreground: COLORS.primary, background: COLORS.pageBg },
  { name: 'border of a form field', foreground: COLORS.textMuted, background: COLORS.surface },
  {
    name: 'overdue stripe on an overdue card',
    foreground: COLORS.danger,
    background: COLORS.dangerBg,
  },
];

/** A pair as Figma draws it, with the ratio DESIGN 8.1 documents for it. */
export interface FigmaPair extends ColorPair {
  readonly documentedRatio: number;
}

/**
 * The pairs of DESIGN 8.1 in their original Figma colours. All of them fall short of
 * {@link WCAG_AA_TEXT}, which is why the shipped text colours above differ from Figma's.
 */
export const FIGMA_TEXT_PAIRS: readonly FigmaPair[] = [
  {
    name: 'Medium badge',
    foreground: COLORS.warning,
    background: COLORS.warningBg,
    documentedRatio: 2.47,
  },
  {
    name: 'Low badge',
    foreground: COLORS.success,
    background: COLORS.warningBg,
    documentedRatio: 3.75,
  },
  {
    name: 'High badge and overdue text',
    foreground: COLORS.danger,
    background: COLORS.dangerBg,
    documentedRatio: 4.36,
  },
  {
    name: 'muted text on an overdue card',
    foreground: COLORS.textMuted,
    background: COLORS.dangerBg,
    documentedRatio: 4.03,
  },
  {
    name: 'positive change on a stat card',
    foreground: COLORS.success,
    background: COLORS.surface,
    documentedRatio: 4.12,
  },
];

const HEX_COLOR = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

/** Reads `#rgb` or `#rrggbb` into 0 to 255 channels. Throws for anything else. */
export function parseHexColor(hex: string): [red: number, green: number, blue: number] {
  const digits = HEX_COLOR.exec(hex.trim())?.[1];
  if (digits === undefined) {
    throw new Error(`Not a hex colour: "${hex}"`);
  }
  const full = digits.length === 3 ? [...digits].map((digit) => digit + digit).join('') : digits;
  const value = parseInt(full, 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

/** The sRGB channel as light, per WCAG's definition of relative luminance. */
function linearize(channel: number): number {
  const fraction = channel / 255;
  return fraction <= 0.04045 ? fraction / 12.92 : ((fraction + 0.055) / 1.055) ** 2.4;
}

/** WCAG relative luminance, 0 for black and 1 for white. */
export function relativeLuminance(hex: string): number {
  const [red, green, blue] = parseHexColor(hex).map(linearize);
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/**
 * WCAG contrast ratio between two hex colours, from 1 (identical) to 21 (black on white). The
 * order of the arguments does not matter. The ratio is not rounded: 4.499 does not reach 4.5.
 */
export function contrastRatio(foreground: string, background: string): number {
  const first = relativeLuminance(foreground);
  const second = relativeLuminance(background);
  const [lighter, darker] = first >= second ? [first, second] : [second, first];
  return (lighter + 0.05) / (darker + 0.05);
}
