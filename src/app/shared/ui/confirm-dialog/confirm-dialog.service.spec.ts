import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { pressEscape } from '../../../../testing/keyboard';
import { provideMaterialTesting } from '../../../../testing/material';
import { UI_TEST_TIMEOUT_MS } from '../../../../testing/timeouts';
import { ConfirmDialogData } from './confirm-dialog';
import { ConfirmDialogService } from './confirm-dialog.service';

const QUESTION: ConfirmDialogData = {
  title: 'Delete task?',
  message: 'This cannot be undone.',
  confirmLabel: 'Delete',
  cancelLabel: 'Keep',
};

@Component({
  selector: 'app-confirm-host',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" (click)="ask()">Ask</button>
    <output>{{ answer() }}</output>
  `,
})
class ConfirmHost {
  private readonly confirmDialog = inject(ConfirmDialogService);
  protected readonly answer = signal('not asked');

  /** Overridden by a test that needs the other tone. */
  data: ConfirmDialogData = QUESTION;

  protected async ask(): Promise<void> {
    this.answer.set('waiting');
    this.answer.set(`answer: ${await this.confirmDialog.confirm(this.data)}`);
  }
}

describe('ConfirmDialogService', { timeout: UI_TEST_TIMEOUT_MS }, () => {
  async function open(data: ConfirmDialogData = QUESTION) {
    const view = await render(ConfirmHost, {
      providers: [provideMaterialTesting()],
      componentProperties: { data },
    });
    const user = userEvent.setup();
    const opener = screen.getByRole('button', { name: 'Ask' });
    await user.click(opener);
    const dialog = await screen.findByRole('alertdialog');
    return { view, user, opener, dialog };
  }

  it('opens an alert dialog named after its title and described by its message', async () => {
    const { dialog } = await open();

    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(screen.getByRole('alertdialog', { name: 'Delete task?' })).toBe(dialog);
    const description = document.getElementById(dialog.getAttribute('aria-describedby') ?? '');
    expect(description?.textContent).toBe('This cannot be undone.');
  });

  it('starts with focus on Cancel, so a stray Enter cannot confirm', async () => {
    await open();

    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Keep' })),
    );
  });

  it('answers true when the user confirms, and closes', async () => {
    const { user } = await open();

    await user.click(screen.getByRole('button', { name: 'Delete' }));

    expect(await screen.findByText('answer: true')).toBeTruthy();
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
  });

  it('answers false on Cancel', async () => {
    const { user } = await open();

    await user.click(screen.getByRole('button', { name: 'Keep' }));

    expect(await screen.findByText('answer: false')).toBeTruthy();
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
  });

  it('answers false on Escape', async () => {
    await open();

    pressEscape();

    expect(await screen.findByText('answer: false')).toBeTruthy();
  });

  it('answers false on a click outside the dialog', async () => {
    const { user } = await open();

    const backdrop = document.querySelector('.cdk-overlay-backdrop');
    expect(backdrop).not.toBeNull();
    await user.click(backdrop as Element);

    expect(await screen.findByText('answer: false')).toBeTruthy();
  });

  it('gives focus back to the control that opened it', async () => {
    const { user, opener } = await open();

    await user.click(screen.getByRole('button', { name: 'Keep' }));

    await waitFor(() => expect(document.activeElement).toBe(opener));
  });

  it('paints the confirm button blue unless the action is destructive', async () => {
    await open();

    const confirm = screen.getByRole('button', { name: 'Delete' });
    expect(confirm.classList.contains('tms-btn--primary')).toBe(true);
    expect(confirm.classList.contains('tms-btn--danger')).toBe(false);
  });

  it('paints it red for a destructive action', async () => {
    await open({ ...QUESTION, tone: 'danger' });

    const confirm = screen.getByRole('button', { name: 'Delete' });
    expect(confirm.classList.contains('tms-btn--danger')).toBe(true);
    expect(confirm.classList.contains('tms-btn--primary')).toBe(false);
  });
});
