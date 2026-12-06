/**
 * The icons of the design. Figma has no image or SVG assets: every icon is an emoji or a symbol in
 * a text node (docs/DESIGN.md section 5), so the app draws the same characters. They are
 * decoration next to a text label, so wherever one is rendered it gets `aria-hidden="true"`.
 */
export const EMOJI = {
  /** The logo tile. */
  logo: '📋',
  /** In front of the search box's placeholder. */
  search: '🔍',
  /** The header's activity button. */
  bell: '🔔',
  dashboard: '📊',
  /** The Tasks nav item, the Completed stat card and a completed card's line. */
  done: '✅',
  /** The Calendar nav item and a card's due line. */
  calendar: '📅',
  analytics: '📈',
  team: '👥',
  settings: '⚙️',
  inProgress: '🔄',
  /** The Overdue stat card and an overdue card's line. */
  warning: '⚠️',
  /** A card's actions menu. */
  kebab: '⋮',
  /** The arrow after the name of a dropdown filter (U+25BE). */
  caret: '▾',
} as const;

export type EmojiName = keyof typeof EMOJI;
