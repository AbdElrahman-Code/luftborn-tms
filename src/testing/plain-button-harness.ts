import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';

export interface PlainButtonHarnessFilters extends BaseHarnessFilters {
  /** The button's visible text, matched exactly as a string or by pattern. */
  readonly text?: string | RegExp;
}

/**
 * A plain `<button>`, such as the `tms-btn` buttons of the shared confirm dialog. Material's
 * `MatButtonHarness` only matches buttons that carry a `mat-*-button` attribute, so it cannot find
 * these.
 */
export class PlainButtonHarness extends ComponentHarness {
  static hostSelector = 'button';

  static with(options: PlainButtonHarnessFilters = {}): HarnessPredicate<PlainButtonHarness> {
    return new HarnessPredicate(PlainButtonHarness, options).addOption(
      'text',
      options.text,
      (harness, text) => HarnessPredicate.stringMatches(harness.getText(), text),
    );
  }

  async getText(): Promise<string> {
    return (await this.host()).text();
  }

  async click(): Promise<void> {
    await (await this.host()).click();
  }
}

/** Something that can look up harnesses inside itself, such as a `MatDialogHarness`. */
interface HarnessContainer {
  getHarness<T extends ComponentHarness>(query: HarnessPredicate<T>): Promise<T>;
}

/** Clicks the plain button with the given text inside a container, for example a dialog. */
export async function clickPlainButton(
  container: HarnessContainer,
  text: string | RegExp,
): Promise<void> {
  await (await container.getHarness(PlainButtonHarness.with({ text }))).click();
}
