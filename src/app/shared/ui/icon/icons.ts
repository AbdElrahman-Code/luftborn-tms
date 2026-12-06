/**
 * The icons of the design, in one place. Figma has no image or SVG assets: every icon is a
 * character in a text node (docs/DESIGN.md section 5), so the app draws the same characters, copied
 * from Figma's text nodes code point for code point (variation selectors included). They are
 * written as escapes so that no editor, formatter or encoding can change them.
 *
 * Render an emoji with `<app-icon name="..." />`. The two symbols (`kebab`, `caret`) are plain text
 * in Figma's Inter and are bound as text where they appear.
 */
export const ICONS = {
  /** U+1F4CB, the logo tile (Figma 1:629). */
  logo: '\u{1F4CB}',
  /** U+1F50D, in front of the search placeholder (1:637). */
  search: '\u{1F50D}',
  /** U+1F514, the header's activity button (1:640). */
  bell: '\u{1F514}',
  /** U+1F4CA, the Dashboard nav item and the Total Tasks stat card (1:138, 1:108). */
  dashboard: '\u{1F4CA}',
  /** U+2705, the Tasks nav item, the Completed stat card and a completed card's line (1:59, 1:118). */
  done: '\u{2705}',
  /** U+1F4C5, the Calendar nav item and a card's due line (1:71, 1:422). */
  calendar: '\u{1F4C5}',
  /** U+1F4C8, the Analytics nav item (1:82). */
  analytics: '\u{1F4C8}',
  /** U+1F465, the Team nav item (1:92). */
  team: '\u{1F465}',
  /** U+2699 U+FE0F, the Settings nav item (1:103). */
  settings: '\u{2699}\u{FE0F}',
  /** U+1F504, the In Progress stat card (1:125). */
  inProgress: '\u{1F504}',
  /** U+26A0 U+FE0F, the Overdue stat card and an overdue card's line (1:131, 1:195). */
  warning: '\u{26A0}\u{FE0F}',
  /** U+22EE, a card's actions menu (1:188). Text, not an emoji. */
  kebab: '\u{22EE}',
  /** U+25BE, after the name of a dropdown filter (1:34). Text, not an emoji. */
  caret: '\u{25BE}',
} as const;

export type IconName = keyof typeof ICONS;

/** The icons drawn with `<app-icon>`: every entry but the two text symbols. */
export type EmojiIconName = Exclude<IconName, 'kebab' | 'caret'>;
