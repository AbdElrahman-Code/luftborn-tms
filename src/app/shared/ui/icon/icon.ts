import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { ICONS, type EmojiIconName } from './icons';

/**
 * One icon of the design: the emoji from `ICONS`, decoration beside a text label, so hidden from
 * assistive technology. Its size is the font size the place it sits in sets from the tokens (an
 * emoji is one em square, as in Figma); the font stack prefers the emoji font Figma draws with.
 */
@Component({
  selector: 'app-icon',
  template: '{{ glyph() }}',
  styles: `
    :host {
      font-family: var(--tms-font-family-emoji);
      font-style: normal;
      font-weight: var(--tms-font-weight-regular);
      // Inside a line of text the emoji font's own ascent and descent would otherwise push the
      // line box past the line height Figma gives it (about 1px on Windows).
      vertical-align: top;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', '[attr.data-icon]': 'name()' },
})
export class Icon {
  readonly name = input.required<EmojiIconName>();
  protected readonly glyph = computed(() => ICONS[this.name()]);
}
