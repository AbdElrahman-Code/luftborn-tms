import { DEFAULT_SEARCH_SCOPE, RouteNode, searchScopeOf } from './search-scope';

/** A chain of routes, the first one being the root: `route({}, route({ search: 'team' }))`. */
function route(data: Record<string, unknown> = {}, firstChild: RouteNode | null = null): RouteNode {
  return { data, firstChild };
}

describe('searchScopeOf', () => {
  it('is the search of tasks, as Figma draws the box, when the page declares nothing', () => {
    expect(DEFAULT_SEARCH_SCOPE).toBe('tasks');
    expect(searchScopeOf(route())).toBe('tasks');
    expect(searchScopeOf(route({}, route({ title: 'Analytics' })))).toBe('tasks');
  });

  it('is what the active page declares in its route data', () => {
    expect(searchScopeOf(route({}, route({ search: 'team' })))).toBe('team');
    expect(searchScopeOf(route({}, route({ search: 'tasks' })))).toBe('tasks');
  });

  it('reads the route at the end of the chain, not the ones that lead to it', () => {
    const page = route({ search: 'team' });

    expect(searchScopeOf(route({ search: 'tasks' }, route({}, page)))).toBe('team');
    expect(searchScopeOf(route({ search: 'team' }, route({ search: 'tasks' })))).toBe('tasks');
  });

  it('falls back to the default for a scope it does not know, so a typo costs a word only', () => {
    expect(searchScopeOf(route({}, route({ search: 'tem' })))).toBe('tasks');
    expect(searchScopeOf(route({}, route({ search: false })))).toBe('tasks');
    expect(searchScopeOf(route({}, route({ search: undefined })))).toBe('tasks');
  });
});
