import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import tasksEn from '../../public/i18n/tasks/en.json';
import { provideFakeTaskGateway } from '@testing/fake-task-gateway';
import { FakeBreakpointObserver, provideFakeBreakpoints } from '@testing/breakpoints';
import { provideMaterialTesting } from '@testing/material';
import { stubScrolling } from '@testing/scrolling';
import { UI_TEST_TIMEOUT_MS } from '@testing/timeouts';
import { provideTestTransloco } from '@testing/transloco';
import { App } from './app';
import { routes } from './app.routes';

describe('App', { timeout: UI_TEST_TIMEOUT_MS }, () => {
  beforeEach(async () => {
    stubScrolling();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter(routes),
        provideTestTransloco(),
        provideMaterialTesting(),
        provideFakeTaskGateway(),
        provideFakeBreakpoints(new FakeBreakpointObserver(1280)),
      ],
    }).compileComponents();
  });

  afterEach(() => vi.restoreAllMocks());

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('is the shell and nothing else', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    expect(Array.from(host.children, (child) => child.tagName)).toEqual(['APP-SHELL']);
  });

  it('renders the routed page in the main region of the shell', async () => {
    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl('/tasks');
    await fixture.whenStable();

    const main = (fixture.nativeElement as HTMLElement).querySelector('main');
    expect(main?.querySelector('app-task-list-page')).not.toBeNull();
    await vi.waitFor(() =>
      expect(main?.querySelector('h1')?.textContent?.trim()).toBe(tasksEn.list.title),
    );
  });
});
