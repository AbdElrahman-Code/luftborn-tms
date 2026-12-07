import { inject, Injectable } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';
import { BehaviorSubject, catchError, combineLatest, EMPTY, map, switchMap } from 'rxjs';

/**
 * The browser tab names the page, then the app ("Dashboard · Task Manager"), in the active
 * language (WCAG 2.4.2 Page Titled). A route's `title` is a translation key of the root file, such
 * as `nav.dashboard`; a route without one gets the app's name alone.
 *
 * The title is translated again when the language changes, not only on the next navigation, so the
 * tab never stays in the language the user just left.
 */
@Injectable({ providedIn: 'root' })
export class TranslatedTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly transloco = inject(TranslocoService);
  /** The title key of the current route; `undefined` before the first navigation or without one. */
  private readonly pageKey = new BehaviorSubject<string | undefined>(undefined);

  constructor() {
    super();
    combineLatest([this.pageKey, this.transloco.langChanges$])
      .pipe(
        // Waits for the language's file, which is cached after its first load. If it cannot be
        // loaded the tab keeps its last title.
        switchMap(([key, lang]) =>
          this.transloco.load(lang).pipe(
            map(() => this.compose(key, lang)),
            catchError(() => EMPTY),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((text) => this.title.setTitle(text));
  }

  override updateTitle(snapshot: RouterStateSnapshot): void {
    this.pageKey.next(this.buildTitle(snapshot));
  }

  private compose(key: string | undefined, lang: string): string {
    if (key === undefined) {
      return this.transloco.translate('app.name', {}, lang);
    }
    const page = this.transloco.translate(key, {}, lang);
    return this.transloco.translate('app.documentTitle', { page }, lang);
  }
}
