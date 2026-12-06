import type { EmojiName } from '@shared/ui/icon/emoji';

export type NavItemId = 'dashboard' | 'tasks' | 'calendar' | 'analytics' | 'team' | 'settings';

export interface NavItem {
  readonly id: NavItemId;
  /** Transloco key of the label. */
  readonly labelKey: string;
  /** The item's glyph in Figma (DESIGN 3.5). */
  readonly emoji: EmojiName;
  /** Where the item leads. Absent for an item whose page does not exist, which is shown disabled. */
  readonly route?: string;
}

/** The sidebar, in the order of Figma (DESIGN 3.5). */
export const NAV_ITEMS: readonly NavItem[] = [
  { id: 'dashboard', labelKey: 'nav.dashboard', emoji: 'dashboard', route: '/dashboard' },
  { id: 'tasks', labelKey: 'nav.tasks', emoji: 'done', route: '/tasks' },
  { id: 'calendar', labelKey: 'nav.calendar', emoji: 'calendar' },
  { id: 'analytics', labelKey: 'nav.analytics', emoji: 'analytics', route: '/analytics' },
  { id: 'team', labelKey: 'nav.team', emoji: 'team', route: '/team' },
  { id: 'settings', labelKey: 'nav.settings', emoji: 'settings', route: '/settings' },
];
