export type NavItemId = 'dashboard' | 'tasks' | 'calendar' | 'analytics' | 'team' | 'settings';

export interface NavItem {
  readonly id: NavItemId;
  /** Transloco key of the label. */
  readonly labelKey: string;
  /** Material Symbols Outlined ligature (DESIGN 8.2). */
  readonly icon: string;
  /** Where the item leads. Absent for an item whose page does not exist, which is shown disabled. */
  readonly route?: string;
}

/** The sidebar, in the order of Figma (DESIGN 3.5). */
export const NAV_ITEMS: readonly NavItem[] = [
  { id: 'dashboard', labelKey: 'nav.dashboard', icon: 'dashboard', route: '/dashboard' },
  { id: 'tasks', labelKey: 'nav.tasks', icon: 'task_alt', route: '/tasks' },
  { id: 'calendar', labelKey: 'nav.calendar', icon: 'calendar_month' },
  { id: 'analytics', labelKey: 'nav.analytics', icon: 'analytics', route: '/analytics' },
  { id: 'team', labelKey: 'nav.team', icon: 'group', route: '/team' },
  { id: 'settings', labelKey: 'nav.settings', icon: 'settings', route: '/settings' },
];
