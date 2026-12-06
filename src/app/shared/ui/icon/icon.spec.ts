import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Icon } from './icon';
import { ICONS, type EmojiIconName } from './icons';

describe('Icon', () => {
  let fixture: ComponentFixture<Icon>;

  beforeEach(() => {
    fixture = TestBed.createComponent(Icon);
  });

  it.each(Object.keys(ICONS).filter((name) => name !== 'kebab' && name !== 'caret'))(
    'draws the registry character for %s, hidden from assistive technology',
    async (name) => {
      fixture.componentRef.setInput('name', name as EmojiIconName);
      await fixture.whenStable();

      const host: HTMLElement = fixture.nativeElement;
      expect(host.textContent).toBe(ICONS[name as EmojiIconName]);
      expect(host.getAttribute('aria-hidden')).toBe('true');
      expect(host.getAttribute('data-icon')).toBe(name);
    },
  );
});

describe('ICONS', () => {
  it('holds Figma’s characters code point for code point', () => {
    const codePoints = Object.fromEntries(
      Object.entries(ICONS).map(([name, glyph]) => [
        name,
        [...glyph].map((c) => c.codePointAt(0)!.toString(16).toUpperCase()).join(' '),
      ]),
    );

    expect(codePoints).toEqual({
      logo: '1F4CB',
      search: '1F50D',
      bell: '1F514',
      dashboard: '1F4CA',
      done: '2705',
      calendar: '1F4C5',
      analytics: '1F4C8',
      team: '1F465',
      settings: '2699 FE0F',
      inProgress: '1F504',
      warning: '26A0 FE0F',
      kebab: '22EE',
      caret: '25BE',
    });
  });
});
