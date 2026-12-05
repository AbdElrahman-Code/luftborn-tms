import { HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatButtonHarness } from '@angular/material/button/testing';
import { MatDialog } from '@angular/material/dialog';
import { MatDialogHarness } from '@angular/material/dialog/testing';

import { confirmAction, ConfirmDialogData } from './confirm-dialog';

@Component({ template: '', changeDetection: ChangeDetectionStrategy.OnPush })
class Host {}

const DATA: ConfirmDialogData = {
  title: 'Delete task?',
  message: 'This cannot be undone.',
  confirmLabel: 'Delete',
  cancelLabel: 'Cancel',
  tone: 'danger',
};

describe('confirmAction', () => {
  let fixture: ComponentFixture<Host>;
  let dialog: MatDialog;
  let overlay: HarnessLoader;

  beforeEach(() => {
    fixture = TestBed.createComponent(Host);
    dialog = TestBed.inject(MatDialog);
    overlay = TestbedHarnessEnvironment.documentRootLoader(fixture);
  });

  const button = (text: string): Promise<MatButtonHarness> =>
    overlay.getHarness(MatButtonHarness.with({ text }));

  it('asks with the texts it is given', async () => {
    void confirmAction(dialog, DATA);

    const harness = await overlay.getHarness(MatDialogHarness);

    expect(await harness.getText()).toContain('Delete task?');
    expect(await harness.getText()).toContain('This cannot be undone.');
    expect(await harness.getRole()).toBe('alertdialog');
    await harness.close();
  });

  it('resolves true when the user confirms', async () => {
    const answer = confirmAction(dialog, DATA);

    await (await button('Delete')).click();

    await expect(answer).resolves.toBe(true);
  });

  it('resolves false when the user cancels', async () => {
    const answer = confirmAction(dialog, DATA);

    await (await button('Cancel')).click();

    await expect(answer).resolves.toBe(false);
  });

  it('resolves false when the dialog is dismissed with Escape', async () => {
    const answer = confirmAction(dialog, DATA);

    await (await overlay.getHarness(MatDialogHarness)).close();

    await expect(answer).resolves.toBe(false);
  });

  it('marks Cancel as the initial focus, so Enter by reflex does not confirm', async () => {
    void confirmAction(dialog, DATA);

    // The dialog moves focus after the next render, which jsdom does not wait for; the marker is
    // what the focus trap reads.
    const cancel = await (await button('Cancel')).host();
    const confirmHost = await (await button('Delete')).host();
    expect(await cancel.getAttribute('cdkfocusinitial')).not.toBeNull();
    expect(await confirmHost.getAttribute('cdkfocusinitial')).toBeNull();
    await (await overlay.getHarness(MatDialogHarness)).close();
  });

  it('paints the confirm button as dangerous when the tone says so', async () => {
    void confirmAction(dialog, DATA);

    const confirmHost = await (await button('Delete')).host();

    expect(await confirmHost.hasClass('confirm--danger')).toBe(true);
    await (await overlay.getHarness(MatDialogHarness)).close();
  });

  it('keeps the confirm button plain otherwise', async () => {
    void confirmAction(dialog, { ...DATA, tone: 'primary' });

    const confirmHost = await (await button('Delete')).host();

    expect(await confirmHost.hasClass('confirm--danger')).toBe(false);
    await (await overlay.getHarness(MatDialogHarness)).close();
  });
});
