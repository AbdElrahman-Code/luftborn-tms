import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import ar from '../../../../../public/i18n/ar.json';
import en from '../../../../../public/i18n/en.json';
import { UI_TEST_TIMEOUT_MS } from '../../../../testing/timeouts';
import { provideTestTransloco, switchTestLanguage } from '../../../../testing/transloco';
import { ACTIVITY_DRAWER_TITLE_ID, ActivityDrawer } from './activity-drawer';

describe('ActivityDrawer', { timeout: UI_TEST_TIMEOUT_MS }, () => {
  async function setUp() {
    const closed = vi.fn();
    const view = await render(ActivityDrawer, {
      providers: [provideTestTransloco()],
      on: { closed },
    });
    return { ...view, closed, user: userEvent.setup() };
  }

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
});
