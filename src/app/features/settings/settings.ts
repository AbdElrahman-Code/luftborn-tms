import { ChangeDetectionStrategy, Component, inject, viewChild } from '@angular/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelect, MatSelectModule } from '@angular/material/select';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';

import { isLanguageCode, LanguageService } from '@core/i18n/language.service';
import { logger } from '@core/logging/logger';
import { DemoData } from '@core/state/demo-data';
import { ConfirmDialogService } from '@shared/ui/confirm-dialog/confirm-dialog.service';
import { SvgIcon } from '@shared/ui/icon/svg-icon';
import { injectOpenSnackBar } from '@shared/ui/snack-bar/open-snack-bar';

/** Language of the interface, and the way back to the sample data of the demo. */
@Component({
  selector: 'app-settings',
  imports: [MatFormFieldModule, MatSelectModule, SvgIcon, TranslocoPipe],
  templateUrl: './settings.html',
  styleUrl: './settings.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Settings {
  protected readonly language = inject(LanguageService);
  /** Only the demo backend can reset its data; with a real API the section is not shown. */
  protected readonly demoData = inject(DemoData, { optional: true });
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly openSnackBar = injectOpenSnackBar();
  private readonly transloco = inject(TranslocoService);
  private readonly languageSelect = viewChild.required(MatSelect);

  /** `code` is `any` in the template: Material does not type the value of an option. */
  protected async changeLanguage(code: unknown): Promise<void> {
    if (!isLanguageCode(code)) {
      return;
    }
    try {
      await this.language.use(code);
    } catch (error) {
      logger.warn('[settings] could not switch the language', error);
      // The select already shows the new choice. Make it show the language that is still active.
      this.languageSelect().value = this.language.current();
      void this.openSnackBar(this.transloco.translate('settings.language.failed'));
    }
  }

  protected async resetDemoData(): Promise<void> {
    const confirmed = await this.confirmDialog.confirm({
      title: this.transloco.translate('settings.demoData.confirmTitle'),
      message: this.transloco.translate('settings.demoData.confirmMessage'),
      confirmLabel: this.transloco.translate('settings.demoData.confirm'),
      cancelLabel: this.transloco.translate('common.cancel'),
      tone: 'danger',
    });
    if (!confirmed) {
      return;
    }
    this.demoData?.reset();
    await this.openSnackBar(this.transloco.translate('settings.demoData.done'));
  }
}
