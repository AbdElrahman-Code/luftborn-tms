import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import type { EmojiIconName } from '../icon/icons';
import { ICONS } from '../icon/icons';
import { EmptyState } from './empty-state';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [EmptyState],
  template: `
    <app-empty-state heading="No tasks" [hint]="hint" [icon]="icon" [live]="live">
      <button type="button">Add task</button>
    </app-empty-state>
  `,
})
class Host {
  hint: string | undefined;
  icon: EmojiIconName | undefined;
  live = false;
}

describe('EmptyState', () => {
  let fixture: ComponentFixture<Host>;
  let root: HTMLElement;

  const state = (): HTMLElement => root.querySelector('app-empty-state') as HTMLElement;

  async function render(setup: (host: Host) => void = () => undefined): Promise<void> {
    setup(fixture.componentInstance);
    fixture.detectChanges();
    await fixture.whenStable();
  }

  beforeEach(() => {
    fixture = TestBed.createComponent(Host);
    root = fixture.nativeElement;
  });

  it('shows the heading and projects the action', async () => {
    await render();

    expect(root.querySelector('.heading')?.textContent).toBe('No tasks');
    expect(root.querySelector('.actions button')?.textContent).toBe('Add task');
  });

  it('leaves out the hint and the icon unless given', async () => {
    await render();

    expect(root.querySelector('.hint')).toBeNull();
    expect(root.querySelector('app-icon')).toBeNull();
  });

  it('shows the hint and a decorative icon when given', async () => {
    await render((host) => {
      host.hint = 'Try another search.';
      host.icon = 'search';
    });

    expect(root.querySelector('.hint')?.textContent).toBe('Try another search.');
    const icon = root.querySelector('app-icon');
    expect(icon?.textContent?.trim()).toBe(ICONS.search);
    expect(icon?.getAttribute('aria-hidden')).toBe('true');
  });

  it('is silent unless it is a live region', async () => {
    await render();

    expect(state().getAttribute('role')).toBeNull();
  });

  it('announces itself politely when live', async () => {
    await render((host) => (host.live = true));

    expect(state().getAttribute('role')).toBe('status');
  });
});
