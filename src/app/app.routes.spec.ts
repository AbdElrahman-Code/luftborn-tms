import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter, Router, TitleStrategy } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import en from '../../public/i18n/en.json';
import tasksEn from '../../public/i18n/tasks/en.json';
import { provideFakeTaskGateway } from '@testing/fake-task-gateway';
import { provideTestTransloco } from '@testing/transloco';
import { TranslatedTitleStrategy } from '@core/i18n/translated-title-strategy';
import { routes } from './app.routes';

describe('routes', () => {
  let harness: RouterTestingHarness;
  let router: Router;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        provideTestTransloco(),
        provideFakeTaskGateway(),
        { provide: TitleStrategy, useClass: TranslatedTitleStrategy },
      ],
    });
    harness = await RouterTestingHarness.create();
    router = TestBed.inject(Router);
  });

  it.each([
    ['/dashboard', en.nav.dashboard],
    ['/tasks', tasksEn.list.title],
    ['/analytics', en.nav.analytics],
    ['/team', en.nav.team],
    ['/settings', en.nav.settings],
  ])('%s renders its page', async (url, heading) => {
    await harness.navigateByUrl(url);

    expect(router.url).toBe(url);
    await vi.waitFor(() =>
      expect(harness.routeNativeElement?.querySelector('h1')?.textContent?.trim()).toBe(heading),
    );
  });

  it.each([
    ['/dashboard', 'Dashboard · Task Manager'],
    ['/tasks', 'Tasks · Task Manager'],
    ['/analytics', 'Analytics · Task Manager'],
    ['/team', 'Team · Task Manager'],
    ['/settings', 'Settings · Task Manager'],
  ])('%s names the browser tab after the page (WCAG 2.4.2)', async (url, title) => {
    await harness.navigateByUrl(url);

    await vi.waitFor(() => expect(TestBed.inject(Title).getTitle()).toBe(title));
  });

  it.each([
    ['the empty path', '/'],
    ['an unknown URL', '/no/such/page'],
    ['an unknown nested URL under a feature', '/tasks/task-001/edit'],
    ['the old URL of the team page', '/users'],
  ])('sends %s to the dashboard', async (_label, url) => {
    await harness.navigateByUrl(url);

    expect(router.url).toBe('/dashboard');
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent?.trim()).toBe(
      en.nav.dashboard,
    );
  });

  it('loads every feature lazily, so none of them lands in the initial bundle', () => {
    const features = routes.filter((route) =>
      ['dashboard', 'tasks', 'analytics', 'team', 'settings'].includes(route.path ?? ''),
    );

    expect(features).toHaveLength(5);
    for (const route of features) {
      expect(route.component).toBeUndefined();
      expect(route.loadComponent).toBeTypeOf('function');
    }
  });

  it('shows the board of tasks on the dashboard', async () => {
    await harness.navigateByUrl('/dashboard');

    expect(harness.routeNativeElement?.querySelector('app-board-page')).not.toBeNull();
  });
});
