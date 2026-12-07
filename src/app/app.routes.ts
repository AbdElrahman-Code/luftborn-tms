import { Routes } from '@angular/router';

import type { SearchScope } from '@core/layout/search-scope';

/**
 * Every feature is loaded on demand with `loadComponent`, so each one ends up in its own chunk and
 * none of them weighs on the initial bundle. A redirect and a wildcard keep every URL landing on a
 * real page.
 *
 * The search box in the header says what it looks through. That is the tasks, unless a route
 * declares otherwise in `data.search`; the team page narrows the cards by name.
 *
 * A `title` is a translation key; `TranslatedTitleStrategy` turns it into "Dashboard · Task
 * Manager" in the active language.
 */
export const routes: Routes = [
  {
    path: 'dashboard',
    title: 'nav.dashboard',
    loadComponent: () => import('@features/dashboard/dashboard').then((m) => m.Dashboard),
  },
  {
    path: 'tasks',
    title: 'nav.tasks',
    loadComponent: () =>
      import('@features/tasks/pages/task-list-page/task-list-page').then((m) => m.TaskListPage),
  },
  {
    path: 'analytics',
    title: 'nav.analytics',
    loadComponent: () =>
      import('@features/analytics/pages/analytics-page/analytics-page').then(
        (m) => m.AnalyticsPage,
      ),
  },
  {
    path: 'team',
    title: 'nav.team',
    data: { search: 'team' satisfies SearchScope },
    loadComponent: () => import('@features/team/pages/team-page/team-page').then((m) => m.TeamPage),
  },
  {
    path: 'settings',
    title: 'nav.settings',
    loadComponent: () => import('@features/settings/settings').then((m) => m.Settings),
  },
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  { path: '**', redirectTo: 'dashboard' },
];
