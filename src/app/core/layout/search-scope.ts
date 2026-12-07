import { Data } from '@angular/router';

/** What the search box in the header looks through. */
export const SEARCH_SCOPES = ['tasks', 'team'] as const;

/**
 * What the search box in the header looks through on a page. It picks the box's texts
 * (`header.search.<scope>.placeholder` and `.label`), and a route declares it in app.routes.ts as
 * `data: { search: '<scope>' }`.
 */
export type SearchScope = (typeof SEARCH_SCOPES)[number];

/** The scope of a page that declares none: the board, the list, and the box as Figma draws it. */
export const DEFAULT_SEARCH_SCOPE: SearchScope = 'tasks';

/** The part of a router snapshot that is read, so that a spec can use plain objects. */
export interface RouteNode {
  readonly data: Data;
  readonly firstChild: RouteNode | null;
}

const isSearchScope = (value: unknown): value is SearchScope =>
  SEARCH_SCOPES.some((scope) => scope === value);

/**
 * The scope that the active page declares in its route data: the route at the end of the chain of
 * first children. Anything it does not recognise is the default, so a typo costs a wrong word in
 * the box and not a broken page.
 */
export function searchScopeOf(root: RouteNode): SearchScope {
  let route = root;
  while (route.firstChild) {
    route = route.firstChild;
  }
  const declared: unknown = route.data['search'];
  return isSearchScope(declared) ? declared : DEFAULT_SEARCH_SCOPE;
}
