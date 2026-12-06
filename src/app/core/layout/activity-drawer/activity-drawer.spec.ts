import { signal } from '@angular/core';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import ar from '../../../../../public/i18n/ar.json';
import en from '../../../../../public/i18n/en.json';
import { UI_TEST_TIMEOUT_MS } from '@testing/timeouts';
import { provideTestTransloco, switchTestLanguage } from '@testing/transloco';
import { NOW } from '@shared/utils/clock';
import { ActivityEntry, ActivityFeed } from '@core/state/activity-feed';
import { ACTIVITY_DRAWER_TITLE_ID, ActivityDrawer } from './activity-drawer';

describe('ActivityDrawer', { timeout: UI_TEST_TIMEOUT_MS }, () => {
  const now = new Date('2026-12-06T12:00:00.000Z');
  const minutesAgo = (minutes: number): string =>
    new Date(now.getTime() - minutes * 60_000).toISOString();

  async function setUp(events?: readonly ActivityEntry[]) {
    const closed = vi.fn();
    const feed = signal<readonly ActivityEntry[]>(events ?? []);
    const view = await render(ActivityDrawer, {
      providers: [
        provideTestTransloco(),
        { provide: NOW, useValue: () => now },
        events ? [{ provide: ActivityFeed, useValue: { events: feed.asReadonly() } }] : [],
      ],
      inputs: { open: true },
      on: { closed },
    });
    return { ...view, closed, feed, user: userEvent.setup() };
  }

  const EVENTS: readonly ActivityEntry[] = [
    {
      id: 'e4',
      type: 'moved',
      title: 'Fix login',
      at: minutesAgo(0),
      from: 'in_progress',
      to: 'done',
    },
    { id: 'e3', type: 'deleted', title: 'Old task', at: minutesAgo(5) },
    { id: 'e2', type: 'updated', title: 'Write docs', at: minutesAgo(120) },
    { id: 'e1', type: 'created', title: 'Write docs', at: minutesAgo(60 * 24) },
  ];

  it('has the title "Recent activity", with the id that the drawer is named by', async () => {
    await setUp();

    const title = screen.getByRole('heading', { level: 2, name: en.activity.title });

    expect(title.id).toBe(ACTIVITY_DRAWER_TITLE_ID);
  });

  it('says that there is nothing to show yet', async () => {
    await setUp();

    expect(screen.getByText(en.activity.empty)).toBeTruthy();
  });

  it('has a close button that says that it was pressed', async () => {
    const { user, closed } = await setUp();

    await user.click(screen.getByRole('button', { name: en.activity.close }));

    expect(closed).toHaveBeenCalledOnce();
  });

  it('follows the language of the app', async () => {
    const { fixture } = await setUp();

    await switchTestLanguage('ar');
    await fixture.whenStable();

    expect(screen.getByRole('heading', { level: 2, name: ar.activity.title })).toBeTruthy();
    expect(screen.getByText(ar.activity.empty)).toBeTruthy();
    expect(screen.getByRole('button', { name: ar.activity.close })).toBeTruthy();
  });

  describe('with activity', () => {
    it('lists the events newest first, each worded for its type, with how long ago it was', async () => {
      await setUp(EVENTS);

      const list = screen.getByRole('list', { name: en.activity.list });
      const items = within(list).getAllByRole('listitem');

      expect(items.map((item) => item.querySelector('.text')?.textContent?.trim())).toEqual([
        'Moved “Fix login” from In Progress to Done',
        'Deleted “Old task”',
        'Updated “Write docs”',
        'Created “Write docs”',
      ]);
      expect(items.map((item) => item.querySelector('time')?.textContent?.trim())).toEqual([
        'now',
        '5 minutes ago',
        '2 hours ago',
        'yesterday',
      ]);
      expect(items[1].querySelector('time')?.getAttribute('datetime')).toBe(EVENTS[1].at);
      expect(screen.queryByText(en.activity.empty)).toBeNull();
    });

    it('shows a new event as soon as it is recorded', async () => {
      const { feed, fixture } = await setUp([]);
      expect(screen.getByText(en.activity.empty)).toBeTruthy();

      feed.set([EVENTS[1]]);
      await fixture.whenStable();

      expect(screen.getByText('Deleted “Old task”')).toBeTruthy();
    });

    it('words the events and the times in Arabic when the app is in Arabic', async () => {
      const { fixture } = await setUp(EVENTS);

      await switchTestLanguage('ar');
      await fixture.whenStable();

      const items = screen.getAllByRole('listitem');
      expect(items[0].querySelector('.text')?.textContent?.trim()).toBe(
        `نُقلت «Fix login» من ${ar.activity.status.in_progress} إلى ${ar.activity.status.done}`,
      );
      expect(items[1].querySelector('time')?.textContent?.trim()).toBe(
        new Intl.RelativeTimeFormat('ar', { numeric: 'auto' }).format(-5, 'minute'),
      );
    });
  });
});
