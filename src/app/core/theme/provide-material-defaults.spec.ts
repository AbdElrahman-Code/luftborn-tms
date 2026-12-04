import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatIconModule, MatIconRegistry } from '@angular/material/icon';
import { MAT_SNACK_BAR_DEFAULT_OPTIONS, MatSnackBar } from '@angular/material/snack-bar';
import { render, screen } from '@testing-library/angular';

import {
  ICON_FONT_SET_CLASS,
  provideMaterialDefaults,
  SNACK_BAR_DURATION_MS,
} from './provide-material-defaults';

@Component({
  selector: 'app-icon-host',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule],
  template: `<mat-icon data-testid="icon">dashboard</mat-icon>
    <mat-icon data-testid="other-font" fontSet="material-icons">dashboard</mat-icon>`,
})
class IconHost {}

describe('provideMaterialDefaults', () => {
  it('makes Material Symbols Outlined the font of every icon', () => {
    TestBed.configureTestingModule({ providers: [provideMaterialDefaults()] });

    expect(TestBed.inject(MatIconRegistry).getDefaultFontSetClass()).toEqual([ICON_FONT_SET_CLASS]);
  });

  it('puts that font on a rendered <mat-icon>, and still lets one icon choose another font', async () => {
    await render(IconHost, { providers: [provideMaterialDefaults()] });

    const icon = screen.getByTestId('icon');
    expect(icon.classList.contains('material-symbols-outlined')).toBe(true);
    expect(icon.classList.contains('material-icons')).toBe(false);
    expect(icon.textContent).toBe('dashboard');
    expect(screen.getByTestId('other-font').classList.contains('material-icons')).toBe(true);
  });

  it('keeps snackbars for 4 seconds and announces them politely, not assertively', () => {
    TestBed.configureTestingModule({ providers: [provideMaterialDefaults()] });

    expect(TestBed.inject(MAT_SNACK_BAR_DEFAULT_OPTIONS)).toEqual({
      duration: SNACK_BAR_DURATION_MS,
      politeness: 'polite',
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
    snackBar.dismiss();
  });
});
