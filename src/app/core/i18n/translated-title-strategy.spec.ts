import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter, Router, TitleStrategy } from '@angular/router';

import ar from '../../../../public/i18n/ar.json';
import en from '../../../../public/i18n/en.json';
import { provideTestTransloco, switchTestLanguage } from '@testing/transloco';
import { TranslatedTitleStrategy } from './translated-title-strategy';

@Component({ template: '', changeDetection: ChangeDetectionStrategy.OnPush })
class Blank {}

describe('TranslatedTitleStrategy', () => {
  let router: Router;
  let title: Title;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideTestTransloco(),
        provideRouter([
          { path: 'dashboard', title: 'nav.dashboard', component: Blank },
          { path: 'team', title: 'nav.team', component: Blank },
          { path: 'untitled', component: Blank },
        ]),
        { provide: TitleStrategy, useClass: TranslatedTitleStrategy },
      ],
    });
    router = TestBed.inject(Router);
    title = TestBed.inject(Title);
    await switchTestLanguage('en');
  });

  afterEach(() => title.setTitle(''));

  it('names the page, then the app', async () => {
    await router.navigateByUrl('/dashboard');

    expect(title.getTitle()).toBe('Dashboard · Task Manager');
    expect(title.getTitle()).toBe(`${en.nav.dashboard} · ${en.app.name}`);
  });

  it('follows the navigation', async () => {
    await router.navigateByUrl('/dashboard');
    await router.navigateByUrl('/team');

    expect(title.getTitle()).toBe(`${en.nav.team} · ${en.app.name}`);
  });

  it('translates the title again when the language changes, without a navigation', async () => {
    await router.navigateByUrl('/team');

    await switchTestLanguage('ar');

    expect(title.getTitle()).toBe(`${ar.nav.team} · ${ar.app.name}`);
  });

  it('names only the app on a route without a title', async () => {
    await router.navigateByUrl('/untitled');

    expect(title.getTitle()).toBe(en.app.name);
  });
});
