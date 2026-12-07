import { TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';

import { provideMaterialTesting } from '@testing/material';
import {
  injectOpenSnackBar,
  OpenSnackBar,
  SNACK_BAR_DURATION_MS,
  SNACK_BAR_PANEL_CLASS,
} from './open-snack-bar';

describe('injectOpenSnackBar', () => {
  let openSnackBar: OpenSnackBar;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideMaterialTesting()] });
    openSnackBar = TestBed.runInInjectionContext(() => injectOpenSnackBar());
  });

  afterEach(() => TestBed.inject(MatSnackBar).dismiss());

  it('shows the message for 4 seconds, politely, with the app panel class', async () => {
    await openSnackBar('Saved');

    const ref = TestBed.inject(MatSnackBar)._openedSnackBarRef;
    expect(ref?.containerInstance.snackBarConfig).toMatchObject({
      duration: SNACK_BAR_DURATION_MS,
      politeness: 'polite',
      panelClass: SNACK_BAR_PANEL_CLASS,
    });
    expect(SNACK_BAR_DURATION_MS).toBe(4000);
    expect(document.querySelector(`.${SNACK_BAR_PANEL_CLASS}`)?.textContent).toContain('Saved');
  });

  it('adds an action button when given one', async () => {
    await openSnackBar('Task created', 'Dismiss');

    expect(document.querySelector(`.${SNACK_BAR_PANEL_CLASS} button`)?.textContent).toContain(
      'Dismiss',
    );
  });

  it('can be called outside an injection context once it has been injected', async () => {
    const later = (): Promise<void> => openSnackBar('Later');

    await expect(later()).resolves.toBeUndefined();
    expect(document.querySelector(`.${SNACK_BAR_PANEL_CLASS}`)).not.toBeNull();
  });
});
