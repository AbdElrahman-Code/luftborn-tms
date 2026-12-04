import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import en from '../../public/i18n/en.json';
import { provideTestTransloco } from '../testing/transloco';
import { App } from './app';
import { routes } from './app.routes';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes), provideTestTransloco()],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('renders the routed page inside its router outlet', async () => {
    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl('/tasks');
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('router-outlet')?.nextElementSibling?.tagName).toBe('APP-TASKS');
    expect(host.querySelector('h1')?.textContent).toBe(en.nav.tasks);
  });
});
