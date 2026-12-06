import { TestBed } from '@angular/core/testing';
import { MAT_SNACK_BAR_DEFAULT_OPTIONS, MatSnackBar } from '@angular/material/snack-bar';

import {
  provideMaterialDefaults,
  SNACK_BAR_DURATION_MS,
  SNACK_BAR_PANEL_CLASS,
} from './provide-material-defaults';

describe('provideMaterialDefaults', () => {
  it('keeps snackbars for 4 seconds, announces them politely and gives them the app class', () => {
    TestBed.configureTestingModule({ providers: [provideMaterialDefaults()] });

    expect(TestBed.inject(MAT_SNACK_BAR_DEFAULT_OPTIONS)).toEqual({
      duration: SNACK_BAR_DURATION_MS,
      politeness: 'polite',
      panelClass: SNACK_BAR_PANEL_CLASS,
    });
    expect(SNACK_BAR_DURATION_MS).toBe(4000);
  });

  it('applies those snackbar defaults to a snackbar that nobody configured', () => {
    TestBed.configureTestingModule({ providers: [provideMaterialDefaults()] });

    const snackBar = TestBed.inject(MatSnackBar).open('Saved');

    expect(snackBar.containerInstance.snackBarConfig).toMatchObject({
      duration: 4000,
      politeness: 'polite',
    });
    expect(document.querySelector(`.${SNACK_BAR_PANEL_CLASS}`)).not.toBeNull();
    snackBar.dismiss();
  });
});
