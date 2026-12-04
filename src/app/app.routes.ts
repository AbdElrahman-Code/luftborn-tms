import { Routes } from '@angular/router';

/**
 * Every feature is loaded on demand with `loadComponent`, so each one ends up in its own chunk and
 * none of them weighs on the initial bundle. A redirect and a wildcard keep every URL landing on a
 * real page.
 */
export const routes: Routes = [
  {
    path: 'dashboard',
    loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.Dashboard),
  },
  {
    path: 'tasks',
    loadComponent: () => import('./features/tasks/tasks').then((m) => m.Tasks),
  },
  {
    path: 'users',
    loadComponent: () => import('./features/users/users').then((m) => m.Users),
  },
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  { path: '**', redirectTo: 'dashboard' },
];
