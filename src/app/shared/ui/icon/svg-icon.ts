import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/**
 * Line icons for the controls Figma does not draw: the hamburger, closing a drawer, the phone's
 * search button and its way back, the language check mark, the phone's filter button, the floating
 * "add" button, removing a tag and resetting the demo data. Each is a 24-unit path drawn with a 2px
 * stroke in the current text colour, about as heavy as the design's emoji.
 */
const PATHS = {
  menu: 'M4 6h16M4 12h16M4 18h16',
  close: 'M6 6l12 12M18 6L6 18',
  search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5L20 20',
  back: 'M19 12H5M11 6l-6 6 6 6',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  filter: 'M4 7h16M7 12h10M10 17h4',
  add: 'M12 5v14M5 12h14',
  reset: 'M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4v4.5H9',
} as const;

export type SvgIconName = keyof typeof PATHS;

/**
 * `<app-svg-icon name="close" />`: a decorative icon, 1em square unless the parent sizes it. It is
 * always hidden from assistive technology; the control around it carries the label.
 */
@Component({
  selector: 'app-svg-icon',
  template: `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" focusable="false">
      <path [attr.d]="path()" />
    </svg>
  `,
  styles: `
    :host {
      display: inline-flex;
      flex: none;
      inline-size: 1em;
      block-size: 1em;
    }

    svg {
      inline-size: 100%;
      block-size: 100%;
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', '[attr.data-icon]': 'name()' },
})
export class SvgIcon {
  readonly name = input.required<SvgIconName>();

  protected readonly path = computed(() => PATHS[this.name()]);
}
