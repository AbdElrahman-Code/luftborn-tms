import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Translation, TranslocoLoader } from '@jsverse/transloco';

/**
 * Loads `public/i18n/<lang>.json` over HTTP.
 *
 * The URL is deliberately relative (no leading slash) so it resolves against `<base href>`, which
 * keeps translations working when the app is served from a sub-path such as GitHub Pages.
 */
@Injectable({ providedIn: 'root' })
export class TranslocoHttpLoader implements TranslocoLoader {
  private readonly http = inject(HttpClient);

  getTranslation(lang: string) {
    return this.http.get<Translation>(`i18n/${lang}.json`);
  }
}
